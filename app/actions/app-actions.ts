"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { deriveOutcome } from "@/lib/rules";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { requireAdminProfile, requireProfile } from "@/lib/data";
import { seedUsers } from "@/lib/seed-data";

function requiredString(formData: FormData, key: string) {
  const value = formData.get(key)?.toString().trim();

  if (!value) {
    throw new Error(`Mangler ${key}.`);
  }

  return value;
}

function optionalString(formData: FormData, key: string) {
  const value = formData.get(key)?.toString().trim();

  return value ? value : null;
}

function optionalNumber(formData: FormData, key: string) {
  const value = formData.get(key)?.toString().trim();

  if (!value) {
    return null;
  }

  const number = Number(value);

  if (!Number.isFinite(number)) {
    throw new Error(`Ugyldig tall for ${key}.`);
  }

  return number;
}

function requiredNumber(formData: FormData, key: string) {
  const value = optionalNumber(formData, key);

  if (value == null) {
    throw new Error(`Mangler ${key}.`);
  }

  return value;
}

function safeRedirect(path: string | null, fallback: string) {
  if (path?.startsWith("/") && !path.startsWith("//")) {
    redirect(path);
  }

  redirect(fallback);
}

function toIsoDateTime(value: string) {
  return new Date(value).toISOString();
}

export type LoginState = {
  error: string | null;
};

export async function loginAction(_: LoginState, formData: FormData): Promise<LoginState> {
  const loginName = formData.get("login_name")?.toString();
  const password = formData.get("password")?.toString();
  const seedUser = seedUsers.find((candidate) => candidate.loginName === loginName);

  if (!seedUser || !password) {
    return { error: "Velg navn og skriv passord." };
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: seedUser.email,
    password
  });

  if (error) {
    return { error: "Feil navn eller passord." };
  }

  redirect(seedUser.role === "admin" ? "/admin" : "/app");
}

export async function savePredictionAction(formData: FormData) {
  const { supabase, profile } = await requireProfile();
  const matchId = requiredString(formData, "match_id");
  const predictedHomeScore = requiredNumber(formData, "predicted_home_score");
  const predictedAwayScore = requiredNumber(formData, "predicted_away_score");
  const predictedAdvancingTeam = optionalString(formData, "predicted_advancing_team");
  const returnTo = optionalString(formData, "return_to") ?? "/app/tips";

  const { error } = await supabase.from("predictions").upsert(
    {
      user_id: profile.id,
      match_id: matchId,
      predicted_home_score: predictedHomeScore,
      predicted_away_score: predictedAwayScore,
      predicted_outcome: deriveOutcome(predictedHomeScore, predictedAwayScore),
      predicted_advancing_team: predictedAdvancingTeam
    },
    { onConflict: "user_id,match_id" }
  );

  if (error) {
    redirect(`${returnTo}?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/app");
  revalidatePath("/app/tips");
  revalidatePath("/app/kamper");
  safeRedirect(returnTo, "/app/tips");
}

export async function updateNorwayStageAction(formData: FormData) {
  const { supabase } = await requireProfile();
  const stage = requiredString(formData, "norway_stage_prediction");

  const { error } = await supabase.rpc("set_norway_stage_prediction", { new_stage: stage });

  if (error) {
    redirect(`/app/profil?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/app/profil");
  redirect("/app/profil?ok=bonus");
}

export async function createMatchAction(formData: FormData) {
  const { supabase, profile } = await requireAdminProfile();

  const { data, error } = await supabase
    .from("matches")
    .insert({
      home_team: requiredString(formData, "home_team"),
      away_team: requiredString(formData, "away_team"),
      kickoff_at: toIsoDateTime(requiredString(formData, "kickoff_at")),
      stage: requiredString(formData, "stage"),
      group_name: optionalString(formData, "group_name"),
      status: requiredString(formData, "status"),
      home_score: optionalNumber(formData, "home_score"),
      away_score: optionalNumber(formData, "away_score"),
      advancing_team: optionalString(formData, "advancing_team"),
      notes: optionalString(formData, "notes"),
      created_by: profile.id
    })
    .select("id")
    .single();

  if (error) {
    redirect(`/admin?error=${encodeURIComponent(error.message)}`);
  }

  await replaceManualParticipants(data.id, formData);
  revalidatePath("/admin");
  redirect("/admin?ok=match_created");
}

export async function updateMatchAction(formData: FormData) {
  const { supabase } = await requireAdminProfile();
  const matchId = requiredString(formData, "match_id");

  const { error } = await supabase
    .from("matches")
    .update({
      home_team: requiredString(formData, "home_team"),
      away_team: requiredString(formData, "away_team"),
      kickoff_at: toIsoDateTime(requiredString(formData, "kickoff_at")),
      stage: requiredString(formData, "stage"),
      group_name: optionalString(formData, "group_name"),
      status: requiredString(formData, "status"),
      home_score: optionalNumber(formData, "home_score"),
      away_score: optionalNumber(formData, "away_score"),
      advancing_team: optionalString(formData, "advancing_team"),
      notes: optionalString(formData, "notes")
    })
    .eq("id", matchId);

  if (error) {
    redirect(`/admin?error=${encodeURIComponent(error.message)}`);
  }

  await replaceManualParticipants(matchId, formData);
  revalidatePath("/admin");
  revalidatePath("/app");
  redirect("/admin?ok=match_updated");
}

export async function deleteMatchAction(formData: FormData) {
  const { supabase } = await requireAdminProfile();
  const matchId = requiredString(formData, "match_id");
  const { error } = await supabase.from("matches").delete().eq("id", matchId);

  if (error) {
    redirect(`/admin?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/admin");
  revalidatePath("/app");
  redirect("/admin?ok=match_deleted");
}

async function replaceManualParticipants(matchId: string, formData: FormData) {
  const { supabase } = await requireAdminProfile();
  const manualUserIds = formData.getAll("manual_user_ids").map((value) => value.toString());

  const { error: deleteError } = await supabase
    .from("match_participants")
    .delete()
    .eq("match_id", matchId)
    .eq("reason", "manual");

  if (deleteError) {
    throw deleteError;
  }

  if (!manualUserIds.length) {
    return;
  }

  const { error: insertError } = await supabase.from("match_participants").upsert(
    manualUserIds.map((userId) => ({
      match_id: matchId,
      user_id: userId,
      reason: "manual"
    })),
    { onConflict: "match_id,user_id", ignoreDuplicates: true }
  );

  if (insertError) {
    throw insertError;
  }
}

export async function updateSettingsAction(formData: FormData) {
  const { supabase } = await requireAdminProfile();
  const settingsId = optionalString(formData, "settings_id");
  const payload = {
    prediction_lock_minutes_before_kickoff: requiredNumber(
      formData,
      "prediction_lock_minutes_before_kickoff"
    ),
    global_bonus_lock_at: optionalString(formData, "global_bonus_lock_at")
      ? toIsoDateTime(requiredString(formData, "global_bonus_lock_at"))
      : null,
    actual_norway_stage: optionalString(formData, "actual_norway_stage"),
    actual_champion_team: optionalString(formData, "actual_champion_team"),
    allow_norway_as_follow_team: formData.get("allow_norway_as_follow_team") === "on",
    allow_follow_team_changes: formData.get("allow_follow_team_changes") === "on"
  };

  const { error } = settingsId
    ? await supabase.from("settings").update(payload).eq("id", settingsId)
    : await supabase.from("settings").insert(payload);

  if (error) {
    redirect(`/admin?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/admin");
  redirect("/admin?ok=settings");
}

export async function recalculateScoresAction() {
  const { supabase } = await requireAdminProfile();
  const { error } = await supabase.rpc("recalculate_scores");

  if (error) {
    redirect(`/admin?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/admin");
  revalidatePath("/app");
  revalidatePath("/app/leaderboard");
  redirect("/admin?ok=scores");
}

export async function adminResetPasswordAction(formData: FormData) {
  await requireAdminProfile();
  const userId = requiredString(formData, "user_id");
  const password = requiredString(formData, "password");
  const serviceRole = createServiceRoleClient();
  const { error } = await serviceRole.auth.admin.updateUserById(userId, { password });

  if (error) {
    redirect(`/admin?error=${encodeURIComponent(error.message)}`);
  }

  redirect("/admin?ok=password");
}

export async function adminUpsertPredictionAction(formData: FormData) {
  const { supabase } = await requireAdminProfile();
  const userId = requiredString(formData, "user_id");
  const matchId = requiredString(formData, "match_id");
  const predictedHomeScore = requiredNumber(formData, "predicted_home_score");
  const predictedAwayScore = requiredNumber(formData, "predicted_away_score");

  const { error } = await supabase.from("predictions").upsert(
    {
      user_id: userId,
      match_id: matchId,
      predicted_home_score: predictedHomeScore,
      predicted_away_score: predictedAwayScore,
      predicted_outcome: deriveOutcome(predictedHomeScore, predictedAwayScore),
      predicted_advancing_team: optionalString(formData, "predicted_advancing_team")
    },
    { onConflict: "user_id,match_id" }
  );

  if (error) {
    redirect(`/admin?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/admin");
  redirect("/admin?ok=prediction");
}

export async function adminDeletePredictionAction(formData: FormData) {
  const { supabase } = await requireAdminProfile();
  const predictionId = requiredString(formData, "prediction_id");
  const { error } = await supabase.from("predictions").delete().eq("id", predictionId);

  if (error) {
    redirect(`/admin?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/admin");
  redirect("/admin?ok=prediction_deleted");
}
