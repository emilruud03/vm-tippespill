import { redirect } from "next/navigation";
import type {
  BonusScore,
  Match,
  MatchParticipant,
  Participant,
  Prediction,
  PredictionScore,
  Profile,
  Settings
} from "@/lib/types";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function getCurrentContext() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (error || !profile) {
    return null;
  }

  return {
    supabase,
    user,
    profile: profile as Profile
  };
}

export async function requireProfile() {
  const context = await getCurrentContext();

  if (!context) {
    redirect("/login");
  }

  return context;
}

export async function requireUserProfile() {
  const context = await requireProfile();

  if (context.profile.role === "admin") {
    redirect("/admin");
  }

  return context;
}

export async function requireAdminProfile() {
  const context = await requireProfile();

  if (context.profile.role !== "admin") {
    redirect("/app");
  }

  return context;
}

export async function getParticipant(userId: string) {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase.from("participants").select("*").eq("user_id", userId).single();

  return (data as Participant | null) ?? null;
}

export async function getSettings() {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("settings")
    .select("*")
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  return (data as Settings | null) ?? null;
}

export async function getAllMatches() {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("matches")
    .select("*")
    .order("kickoff_at", { ascending: true });

  return (data as Match[] | null) ?? [];
}

export async function getParticipantsWithProfiles() {
  const supabase = await createServerSupabaseClient();
  const { data: profiles } = await supabase
    .from("profiles")
    .select("*")
    .eq("role", "user")
    .order("display_name", { ascending: true });
  const { data: participants } = await supabase.from("participants").select("*");

  return {
    profiles: ((profiles as Profile[] | null) ?? []).filter((profile) => profile.role === "user"),
    participants: (participants as Participant[] | null) ?? []
  };
}

export async function getCompetitionData() {
  const supabase = await createServerSupabaseClient();
  const [
    { data: profiles },
    { data: participants },
    { data: matches },
    { data: matchParticipants },
    { data: predictions },
    { data: predictionScores },
    { data: bonusScores },
    { data: settings }
  ] = await Promise.all([
    supabase.from("profiles").select("*").order("display_name", { ascending: true }),
    supabase.from("participants").select("*"),
    supabase.from("matches").select("*").order("kickoff_at", { ascending: true }),
    supabase.from("match_participants").select("*"),
    supabase.from("predictions").select("*"),
    supabase.from("prediction_scores").select("*"),
    supabase.from("bonus_scores").select("*"),
    supabase.from("settings").select("*").order("updated_at", { ascending: false }).limit(1)
  ]);

  return {
    profiles: (profiles as Profile[] | null) ?? [],
    participants: (participants as Participant[] | null) ?? [],
    matches: (matches as Match[] | null) ?? [],
    matchParticipants: (matchParticipants as MatchParticipant[] | null) ?? [],
    predictions: (predictions as Prediction[] | null) ?? [],
    predictionScores: (predictionScores as PredictionScore[] | null) ?? [],
    bonusScores: (bonusScores as BonusScore[] | null) ?? [],
    settings: ((settings as Settings[] | null) ?? [])[0] ?? null
  };
}

export function pointsForUser(
  userId: string,
  predictionScores: PredictionScore[],
  bonusScores: BonusScore[]
) {
  const matchPoints = predictionScores
    .filter((score) => score.user_id === userId)
    .reduce((sum, score) => sum + score.points, 0);
  const bonusPoints = bonusScores
    .filter((score) => score.user_id === userId)
    .reduce((sum, score) => sum + score.points, 0);

  return {
    matchPoints,
    bonusPoints,
    totalPoints: matchPoints + bonusPoints
  };
}
