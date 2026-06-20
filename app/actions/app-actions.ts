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
    const message = error.message ?? "";

    if (message.toLowerCase().includes("delete requires a where clause")) {
      const fallbackError = await recalculateScoresManually();

      if (fallbackError) {
        redirect(`/admin?error=${encodeURIComponent(fallbackError)}`);
      }
    } else {
      redirect(`/admin?error=${encodeURIComponent(error.message)}`);
    }
  }

  revalidatePath("/admin");
  revalidatePath("/app");
  revalidatePath("/app/leaderboard");
  redirect("/admin?ok=scores");
}

async function recalculateScoresManually(): Promise<string | null> {
  const { supabase } = await requireAdminProfile();

  const clearPredictionScores = await supabase
    .from("prediction_scores")
    .delete()
    .neq("id", "00000000-0000-0000-0000-000000000000");

  if (clearPredictionScores.error) {
    return clearPredictionScores.error.message;
  }

  const clearBonusScores = await supabase
    .from("bonus_scores")
    .delete()
    .neq("id", "00000000-0000-0000-0000-000000000000");

  if (clearBonusScores.error) {
    return clearBonusScores.error.message;
  }

  const [{ data: matches, error: matchesError }, { data: predictions, error: predictionsError }] =
    await Promise.all([
      supabase
        .from("matches")
        .select("id,home_team,away_team,home_score,away_score,advancing_team,status")
        .eq("status", "finished")
        .not("home_score", "is", null)
        .not("away_score", "is", null),
      supabase
        .from("predictions")
        .select(
          "id,user_id,match_id,predicted_home_score,predicted_away_score,predicted_outcome,predicted_advancing_team"
        )
    ]);

  if (matchesError) {
    return matchesError.message;
  }

  if (predictionsError) {
    return predictionsError.message;
  }

  const matchById = new Map((matches ?? []).map((match) => [match.id, match]));
  const predictionScoreRows: Record<string, unknown>[] = [];

  for (const prediction of predictions ?? []) {
    const match = matchById.get(prediction.match_id);

    if (!match) {
      continue;
    }

    const isExactScore =
      prediction.predicted_home_score === match.home_score &&
      prediction.predicted_away_score === match.away_score;
    const isNorwayMatch =
      match.home_team.toLowerCase() === "norge" || match.away_team.toLowerCase() === "norge";

    let points = 0;
    let isCorrectOutcome = false;
    let explanation = "Feil tips";

    if (match.advancing_team) {
      const hasCorrectAdvancingTeam =
        prediction.predicted_advancing_team != null &&
        prediction.predicted_advancing_team.toLowerCase() === match.advancing_team.toLowerCase();

      if (hasCorrectAdvancingTeam) {
        isCorrectOutcome = true;
        points = isExactScore ? 3 : 1;
        explanation = isExactScore ? "Riktig lag videre og eksakt score" : "Riktig lag videre";
      } else {
        explanation = "Feil lag videre";
      }
    } else {
      const actualOutcome = deriveOutcome(match.home_score ?? 0, match.away_score ?? 0);
      isCorrectOutcome = prediction.predicted_outcome === actualOutcome;

      if (isExactScore) {
        points = 3;
        explanation = "Eksakt resultat";
      } else if (isCorrectOutcome) {
        points = 1;
        explanation = "Riktig utfall";
      }
    }

    predictionScoreRows.push({
      prediction_id: prediction.id,
      user_id: prediction.user_id,
      match_id: prediction.match_id,
      points,
      is_exact_score: isExactScore,
      is_correct_outcome: isCorrectOutcome,
      is_norway_match: isNorwayMatch,
      explanation
    });
  }

  if (predictionScoreRows.length > 0) {
    const { error: insertPredictionScoresError } = await supabase
      .from("prediction_scores")
      .insert(predictionScoreRows);

    if (insertPredictionScoresError) {
      return insertPredictionScoresError.message;
    }
  }

  const [{ data: participants, error: participantsError }, { data: settingsRows, error: settingsError }] =
    await Promise.all([
      supabase.from("participants").select("user_id,champion_prediction,norway_stage_prediction"),
      supabase.from("settings").select("actual_norway_stage,actual_champion_team").order("updated_at", { ascending: false }).limit(1)
    ]);

  if (participantsError) {
    return participantsError.message;
  }

  if (settingsError) {
    return settingsError.message;
  }

  const settings = settingsRows?.[0];
  const bonusRows: Record<string, unknown>[] = [];

  for (const participant of participants ?? []) {
    if (settings?.actual_norway_stage) {
      const norwayStagePoints =
        participant.norway_stage_prediction &&
        participant.norway_stage_prediction.toLowerCase() === settings.actual_norway_stage.toLowerCase()
          ? 3
          : 0;

      bonusRows.push({
        user_id: participant.user_id,
        bonus_type: "norway_stage",
        points: norwayStagePoints,
        explanation: "Hvor langt Norge kommer"
      });
    }

    if (settings?.actual_champion_team) {
      const championPoints =
        participant.champion_prediction.toLowerCase() === settings.actual_champion_team.toLowerCase()
          ? 5
          : 0;

      bonusRows.push({
        user_id: participant.user_id,
        bonus_type: "champion",
        points: championPoints,
        explanation: "VM-vinner"
      });
    }
  }

  if (bonusRows.length > 0) {
    const { error: insertBonusError } = await supabase.from("bonus_scores").insert(bonusRows);

    if (insertBonusError) {
      return insertBonusError.message;
    }
  }

  return null;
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
