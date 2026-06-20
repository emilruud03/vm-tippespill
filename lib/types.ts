export type Role = "user" | "admin";
export type MatchStatus = "scheduled" | "locked" | "live" | "finished" | "cancelled";
export type MatchParticipantReason = "norway" | "follow_team" | "manual";
export type PredictionOutcome = "H" | "U" | "B";

export type Profile = {
  id: string;
  email: string | null;
  login_name: string;
  display_name: string;
  role: Role;
};

export type Participant = {
  id: string;
  user_id: string;
  followed_team: string;
  champion_prediction: string;
  norway_stage_prediction: string | null;
};

export type Match = {
  id: string;
  home_team: string;
  away_team: string;
  kickoff_at: string;
  stage: string;
  group_name: string | null;
  status: MatchStatus;
  home_score: number | null;
  away_score: number | null;
  advancing_team: string | null;
  notes: string | null;
  created_by: string | null;
};

export type MatchParticipant = {
  id: string;
  match_id: string;
  user_id: string;
  reason: MatchParticipantReason;
};

export type Prediction = {
  id: string;
  user_id: string;
  match_id: string;
  predicted_home_score: number;
  predicted_away_score: number;
  predicted_outcome: PredictionOutcome | null;
  predicted_advancing_team: string | null;
  submitted_at: string | null;
  updated_at: string | null;
};

export type PredictionScore = {
  id: string;
  prediction_id: string;
  user_id: string;
  match_id: string;
  points: number;
  is_exact_score: boolean;
  is_correct_outcome: boolean;
  is_norway_match: boolean;
  explanation: string | null;
};

export type BonusScore = {
  id: string;
  user_id: string;
  bonus_type: "norway_stage" | "champion";
  points: number;
  explanation: string | null;
};

export type Settings = {
  id: string;
  prediction_lock_minutes_before_kickoff: number | null;
  global_bonus_lock_at: string | null;
  actual_norway_stage: string | null;
  actual_champion_team: string | null;
  allow_norway_as_follow_team: boolean | null;
  allow_follow_team_changes: boolean | null;
};

export type LeaderboardRow = {
  placement: number;
  user_id: string;
  display_name: string;
  total_points: number;
  match_points: number;
  bonus_points: number;
  exact_scores: number;
  correct_outcomes: number;
  correct_norway_predictions: number;
  followed_team: string;
  champion_prediction: string;
};

export type MatchPredictionStatus = {
  user_id: string;
  display_name: string;
  has_predicted: boolean;
  prediction_visible: boolean;
  predicted_home_score: number | null;
  predicted_away_score: number | null;
  predicted_advancing_team: string | null;
};

export const matchStatuses: { value: MatchStatus; label: string }[] = [
  { value: "scheduled", label: "Planlagt" },
  { value: "locked", label: "Låst" },
  { value: "live", label: "Pågår" },
  { value: "finished", label: "Ferdig" },
  { value: "cancelled", label: "Avlyst" }
];

export const norwayStages = [
  "Gruppespill",
  "Runde av 32",
  "Åttedelsfinale",
  "Kvartfinale",
  "Semifinale",
  "Finale",
  "Vinner"
] as const;

export const worldCupStages = [
  "Gruppespill",
  "Runde av 32",
  "Åttedelsfinale",
  "Kvartfinale",
  "Semifinale",
  "Bronsefinale",
  "Finale"
] as const;
