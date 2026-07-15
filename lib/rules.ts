import type { MatchStatus, PredictionOutcome } from "@/lib/types";

export type RulesParticipant = {
  userId: string;
  followedTeam: string;
};

export type RulesMatch = {
  id: string;
  homeTeam: string;
  awayTeam: string;
  kickoffAt: Date;
  status?: MatchStatus;
  advancingTeam?: string | null;
};

export type RulesMatchLink = {
  matchId: string;
  userId: string;
  reason: "norway" | "follow_team" | "manual";
};

export type RulesPrediction = {
  homeScore: number;
  awayScore: number;
  advancingTeam?: string | null;
};

export type RulesActualResult = {
  homeScore: number;
  awayScore: number;
  advancingTeam?: string | null;
  isNorwayMatch?: boolean;
  isDoublePointsMatch?: boolean;
};

export type ScoreResult = {
  points: number;
  isExactScore: boolean;
  isCorrectOutcome: boolean;
  explanation: string;
};

export type LeaderboardInput = {
  userId: string;
  name: string;
  matchPoints: number;
  bonusPoints: number;
  correctNorwayPredictions: number;
};

export type RankedLeaderboardRow = LeaderboardInput & {
  placement: number;
  totalPoints: number;
};

function normalizeTeam(team: string) {
  return team.trim().toLocaleLowerCase("nb-NO");
}

export function deriveOutcome(homeScore: number, awayScore: number): PredictionOutcome {
  if (homeScore > awayScore) {
    return "H";
  }

  if (homeScore < awayScore) {
    return "B";
  }

  return "U";
}

export function isNorwayMatch(match: Pick<RulesMatch, "homeTeam" | "awayTeam">) {
  return normalizeTeam(match.homeTeam) === "norge" || normalizeTeam(match.awayTeam) === "norge";
}

export function isNorwayFollowTeamMatch(
  match: Pick<RulesMatch, "homeTeam" | "awayTeam">,
  followedTeam: string
) {
  const homeTeam = normalizeTeam(match.homeTeam);
  const awayTeam = normalizeTeam(match.awayTeam);
  const normalizedFollowedTeam = normalizeTeam(followedTeam);

  return (
    (homeTeam === "norge" && awayTeam === normalizedFollowedTeam) ||
    (awayTeam === "norge" && homeTeam === normalizedFollowedTeam)
  );
}

export function automaticMatchLinks(match: RulesMatch, participants: RulesParticipant[]) {
  const links = new Map<string, RulesMatchLink>();

  if (isNorwayMatch(match)) {
    for (const participant of participants) {
      links.set(participant.userId, {
        matchId: match.id,
        userId: participant.userId,
        reason: "norway"
      });
    }
  }

  for (const participant of participants) {
    const followedTeam = normalizeTeam(participant.followedTeam);

    if (
      followedTeam === normalizeTeam(match.homeTeam) ||
      followedTeam === normalizeTeam(match.awayTeam)
    ) {
      links.set(participant.userId, {
        matchId: match.id,
        userId: participant.userId,
        reason: links.get(participant.userId)?.reason ?? "follow_team"
      });
    }
  }

  return [...links.values()];
}

export function userCanPredictMatch(matchId: string, userId: string, links: RulesMatchLink[]) {
  return links.some((link) => link.matchId === matchId && link.userId === userId);
}

export function predictionLockAt(kickoffAt: Date, minutesBeforeKickoff = 60) {
  return new Date(kickoffAt.getTime() - minutesBeforeKickoff * 60_000);
}

export function matchIsEditable(
  match: Pick<RulesMatch, "kickoffAt" | "status">,
  now: Date,
  minutesBeforeKickoff = 60
) {
  return (
    (match.status ?? "scheduled") === "scheduled" &&
    now.getTime() < predictionLockAt(match.kickoffAt, minutesBeforeKickoff).getTime()
  );
}

export function concretePredictionVisible(
  match: Pick<RulesMatch, "kickoffAt" | "status">,
  now: Date
) {
  return (
    now.getTime() >= match.kickoffAt.getTime() ||
    match.status === "live" ||
    match.status === "finished" ||
    match.status === "cancelled"
  );
}

export function scorePrediction(
  prediction: RulesPrediction,
  actual: RulesActualResult
): ScoreResult {
  const isExactScore =
    prediction.homeScore === actual.homeScore && prediction.awayScore === actual.awayScore;

  const isCorrectOutcome =
    deriveOutcome(prediction.homeScore, prediction.awayScore) ===
    deriveOutcome(actual.homeScore, actual.awayScore);

  const multiplier = actual.isDoublePointsMatch ? 2 : 1;
  const doublePointsExplanation = actual.isDoublePointsMatch
    ? ", doble poeng (Norge mot følgelag)"
    : "";

  if (actual.advancingTeam) {
    const resultPoints = isExactScore ? 3 : isCorrectOutcome ? 1 : 0;
    const correctAdvancingTeam =
      prediction.advancingTeam != null &&
      normalizeTeam(prediction.advancingTeam) === normalizeTeam(actual.advancingTeam);
    const advancePoints = correctAdvancingTeam ? 2 : 0;

    const resultExplanation = isExactScore
      ? "Eksakt resultat"
      : isCorrectOutcome
        ? "Riktig utfall"
        : "Feil resultat";
    const advanceExplanation = correctAdvancingTeam ? "riktig lag videre" : "feil lag videre";

    return {
      points: (resultPoints + advancePoints) * multiplier,
      isExactScore,
      isCorrectOutcome,
      explanation: `${resultExplanation}, ${advanceExplanation}${doublePointsExplanation}`
    };
  }

  if (isExactScore) {
    return {
      points: 3 * multiplier,
      isExactScore: true,
      isCorrectOutcome: true,
      explanation: `Eksakt resultat${doublePointsExplanation}`
    };
  }

  if (isCorrectOutcome) {
    return {
      points: 1 * multiplier,
      isExactScore: false,
      isCorrectOutcome: true,
      explanation: `Riktig utfall${doublePointsExplanation}`
    };
  }

  return {
    points: 0,
    isExactScore: false,
    isCorrectOutcome: false,
    explanation: `Feil tips${doublePointsExplanation}`
  };
}

export function rankLeaderboard(rows: LeaderboardInput[]): RankedLeaderboardRow[] {
  const sorted = [...rows].sort((a, b) => {
    const totalDifference = b.matchPoints + b.bonusPoints - (a.matchPoints + a.bonusPoints);

    if (totalDifference !== 0) {
      return totalDifference;
    }

    const norwayDifference = b.correctNorwayPredictions - a.correctNorwayPredictions;

    if (norwayDifference !== 0) {
      return norwayDifference;
    }

    return a.name.localeCompare(b.name, "nb-NO");
  });

  let previousKey: string | null = null;
  let previousPlacement = 0;

  return sorted.map((row, index) => {
    const totalPoints = row.matchPoints + row.bonusPoints;
    const key = `${totalPoints}:${row.correctNorwayPredictions}`;
    const placement = previousKey === key ? previousPlacement : index + 1;

    previousKey = key;
    previousPlacement = placement;

    return {
      ...row,
      totalPoints,
      placement
    };
  });
}
