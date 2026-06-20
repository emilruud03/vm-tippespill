import fs from "node:fs";
import { createClient } from "@supabase/supabase-js";

function loadEnv(file) {
  if (!fs.existsSync(file)) {
    return {};
  }

  const env = {};

  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();

    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }

    const index = trimmed.indexOf("=");

    if (index === -1) {
      continue;
    }

    const key = trimmed.slice(0, index).trim();
    const value = trimmed
      .slice(index + 1)
      .trim()
      .replace(/^['"]|['"]$/g, "");

    env[key] = value;
  }

  return env;
}

const env = { ...loadEnv(".env"), ...loadEnv(".env.local") };
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY;
const adminPassword = env.DEFAULT_ADMIN_PASSWORD;
const userPassword = env.DEFAULT_USER_PASSWORD;

const expectedUsers = [
  ["Admin", "admin", "admin@vm-tipping.local", "admin"],
  ["Emil", "emil", "emil@vm-tipping.local", "user", "Spania", "Spania"],
  ["Tuva", "tuva", "tuva@vm-tipping.local", "user", "Argentina", "Spania"],
  ["Vebjørn", "vebjorn", "vebjorn@vm-tipping.local", "user", "England", "England"],
  ["Bente", "bente", "bente@vm-tipping.local", "user", "Tyskland", "Spania"],
  ["Tiril", "tiril", "tiril@vm-tipping.local", "user", "Kroatia", "Frankrike"],
  ["Sindre", "sindre", "sindre@vm-tipping.local", "user", "Portugal", "Portugal"],
  ["Rune", "rune", "rune@vm-tipping.local", "user", "Frankrike", "Frankrike"]
];

const results = [];

function ok(name, details = "") {
  results.push({ status: "OK", name, details });
}

function warn(name, details = "") {
  results.push({ status: "WARN", name, details });
}

function fail(name, details = "") {
  results.push({ status: "FAIL", name, details });
}

async function check(name, fn) {
  try {
    await fn();
  } catch (error) {
    fail(name, error.message || String(error));
  }
}

async function countRows(client, table) {
  const { count, error } = await client.from(table).select("id", { count: "exact" }).limit(1);

  if (error) {
    throw error;
  }

  return count ?? 0;
}

if (!url || !anonKey || !serviceRoleKey) {
  throw new Error("Mangler NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY eller SUPABASE_SERVICE_ROLE_KEY.");
}

if (!adminPassword || !userPassword) {
  warn("Password env", "DEFAULT_ADMIN_PASSWORD or DEFAULT_USER_PASSWORD is missing; login checks may fail.");
}

const projectRef = url.match(/^https:\/\/([^.]+)\.supabase\.co/)?.[1] ?? "unknown";
const service = createClient(url, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false }
});
const anon = createClient(url, anonKey, {
  auth: { autoRefreshToken: false, persistSession: false }
});
const admin = createClient(url, anonKey, {
  auth: { autoRefreshToken: false, persistSession: false }
});
const emil = createClient(url, anonKey, {
  auth: { autoRefreshToken: false, persistSession: false }
});

let profiles = [];
let participants = [];
let matches = [];
let matchParticipants = [];

ok("Project ref", projectRef);

await check("Auth: admin login", async () => {
  const { error } = await admin.auth.signInWithPassword({
    email: "admin@vm-tipping.local",
    password: adminPassword
  });

  if (error) {
    throw error;
  }

  ok("Auth: admin login");
});

await check("Auth: Emil login", async () => {
  const { error } = await emil.auth.signInWithPassword({
    email: "emil@vm-tipping.local",
    password: userPassword
  });

  if (error) {
    throw error;
  }

  ok("Auth: Emil login");
});

await check("Auth users exist", async () => {
  const { data, error } = await service.auth.admin.listUsers({ page: 1, perPage: 1000 });

  if (error) {
    throw error;
  }

  const emails = new Set(data.users.map((user) => user.email?.toLowerCase()).filter(Boolean));
  const missing = expectedUsers.map((user) => user[2]).filter((email) => !emails.has(email));

  if (missing.length) {
    throw new Error(`Mangler auth users: ${missing.join(", ")}`);
  }

  ok("Auth users exist", `${expectedUsers.length} expected users found`);
});

await check("Tables reachable with service role", async () => {
  const tables = [
    "profiles",
    "participants",
    "matches",
    "match_participants",
    "predictions",
    "prediction_scores",
    "bonus_scores",
    "settings"
  ];
  const counts = [];

  for (const table of tables) {
    counts.push(`${table}=${await countRows(service, table)}`);
  }

  ok("Tables reachable with service role", counts.join(", "));
});

await check("Seeded profiles", async () => {
  const { data, error } = await service
    .from("profiles")
    .select("id,email,login_name,display_name,role")
    .order("display_name");

  if (error) {
    throw error;
  }

  profiles = data ?? [];
  const byLogin = new Map(profiles.map((profile) => [profile.login_name, profile]));
  const issues = [];

  for (const [displayName, loginName, email, role] of expectedUsers) {
    const profile = byLogin.get(loginName);

    if (!profile) {
      issues.push(`${displayName}: missing profile`);
    } else if (profile.display_name !== displayName || profile.email !== email || profile.role !== role) {
      issues.push(`${displayName}: profile mismatch`);
    }
  }

  if (issues.length) {
    throw new Error(issues.join("; "));
  }

  ok("Seeded profiles", `${profiles.length} profiles`);
});

await check("Seeded participants", async () => {
  const { data, error } = await service
    .from("participants")
    .select("user_id,followed_team,champion_prediction,norway_stage_prediction");

  if (error) {
    throw error;
  }

  participants = data ?? [];
  const profileById = new Map(profiles.map((profile) => [profile.id, profile]));
  const participantByLogin = new Map(
    participants.map((participant) => [profileById.get(participant.user_id)?.login_name, participant])
  );
  const issues = [];

  for (const [, loginName, , , followedTeam, championPrediction] of expectedUsers.filter((user) => user[3] === "user")) {
    const participant = participantByLogin.get(loginName);

    if (!participant) {
      issues.push(`${loginName}: missing participant`);
    } else if (
      participant.followed_team !== followedTeam ||
      participant.champion_prediction !== championPrediction
    ) {
      issues.push(`${loginName}: participant mismatch`);
    }
  }

  if (participants.length !== 7) {
    issues.push(`expected 7 participants, found ${participants.length}`);
  }

  if (issues.length) {
    throw new Error(issues.join("; "));
  }

  ok("Seeded participants", "7 participants with expected teams/champion picks");
});

await check("Settings row", async () => {
  const { data, error } = await service.from("settings").select("*").order("updated_at", { ascending: false });

  if (error) {
    throw error;
  }

  if (!data?.length) {
    throw new Error("No settings row found");
  }

  const latest = data[0];
  const lockMinutes = latest.prediction_lock_minutes_before_kickoff ?? 60;

  if (lockMinutes !== 60) {
    warn("Settings lock minutes", `Expected default 60, got ${lockMinutes}`);
  }

  ok("Settings row", `${data.length} row(s), latest lock=${lockMinutes}`);
});

await check("Core RPCs callable", async () => {
  const { data: adminIsAdmin, error: adminRpcError } = await admin.rpc("is_admin");

  if (adminRpcError) {
    throw adminRpcError;
  }

  const { data: emilIsAdmin, error: emilRpcError } = await emil.rpc("is_admin");

  if (emilRpcError) {
    throw emilRpcError;
  }

  if (adminIsAdmin !== true) {
    throw new Error("Admin is_admin() returned non-true");
  }

  if (emilIsAdmin !== false) {
    throw new Error("Emil is_admin() returned non-false");
  }

  ok("Core RPCs callable", "is_admin true for Admin and false for Emil");
});

await check("Leaderboard RPC", async () => {
  const { data, error } = await emil.rpc("get_leaderboard");

  if (error) {
    throw error;
  }

  if (!Array.isArray(data)) {
    throw new Error("get_leaderboard did not return an array");
  }

  if (data.length !== 7) {
    throw new Error(`Expected 7 leaderboard rows, got ${data.length}`);
  }

  ok("Leaderboard RPC", "7 rows returned");
});

await check("Authenticated read policies", async () => {
  const readable = [
    "profiles",
    "participants",
    "matches",
    "match_participants",
    "prediction_scores",
    "bonus_scores",
    "settings"
  ];
  const counts = [];

  for (const table of readable) {
    counts.push(`${table}=${await countRows(emil, table)}`);
  }

  ok("Authenticated read policies", counts.join(", "));
});

await check("Predictions own-read policy", async () => {
  const count = await countRows(emil, "predictions");
  ok("Predictions own-read policy", `Emil can read own predictions endpoint, count=${count}`);
});

await check("Anonymous access check", async () => {
  const { data, error } = await anon.from("matches").select("id").limit(1);

  if (error) {
    ok("Anonymous access check", `anon cannot read matches: ${error.message}`);
  } else {
    warn(
      "Anonymous access check",
      `anon query succeeded with ${data?.length ?? 0} row(s); if matches exist, verify this is intended`
    );
  }
});

await check("Match linkage sanity", async () => {
  const { data: matchData, error: matchError } = await service.from("matches").select("*");

  if (matchError) {
    throw matchError;
  }

  matches = matchData ?? [];

  const { data: linkData, error: linkError } = await service.from("match_participants").select("*");

  if (linkError) {
    throw linkError;
  }

  matchParticipants = linkData ?? [];

  if (!matches.length) {
    ok("Match linkage sanity", "No matches yet, automatic linkage cannot be validated");
    return;
  }

  const profileById = new Map(profiles.map((profile) => [profile.id, profile]));
  const issues = [];

  for (const match of matches) {
    const links = matchParticipants.filter((link) => link.match_id === match.id);
    const linkedUsers = new Set(links.map((link) => link.user_id));
    const teams = [match.home_team.toLowerCase(), match.away_team.toLowerCase()];
    const isNorway = teams.includes("norge");

    if (isNorway && participants.some((participant) => !linkedUsers.has(participant.user_id))) {
      issues.push(`${match.home_team}-${match.away_team}: missing Norway links`);
    }

    for (const participant of participants) {
      if (teams.includes(participant.followed_team.toLowerCase()) && !linkedUsers.has(participant.user_id)) {
        issues.push(
          `${match.home_team}-${match.away_team}: missing follow-team link for ${
            profileById.get(participant.user_id)?.display_name ?? participant.user_id
          }`
        );
      }
    }
  }

  if (issues.length) {
    throw new Error(issues.join("; "));
  }

  ok("Match linkage sanity", `${matches.length} match(es) checked`);
});

await check("Match RPCs on first match", async () => {
  if (!matches.length) {
    ok("Match RPCs on first match", "Skipped, no matches yet");
    return;
  }

  const first = matches[0];
  const emilProfile = profiles.find((profile) => profile.login_name === "emil");
  const calls = [
    emil.rpc("match_is_editable", { target_match_id: first.id }),
    emil.rpc("predictions_are_public", { target_match_id: first.id }),
    emil.rpc("user_can_predict_match", {
      target_match_id: first.id,
      target_user_id: emilProfile.id
    }),
    emil.rpc("get_match_prediction_status", { target_match_id: first.id })
  ];
  const rpcResults = await Promise.all(calls);
  const error = rpcResults.find((result) => result.error)?.error;

  if (error) {
    throw error;
  }

  ok("Match RPCs on first match", `${first.home_team}-${first.away_team}`);
});

await check("Non-admin recalculate blocked", async () => {
  const { error } = await emil.rpc("recalculate_scores");

  if (!error) {
    throw new Error("Emil could call recalculate_scores without error");
  }

  ok("Non-admin recalculate blocked", error.message);
});

for (const row of results) {
  console.log(`${row.status.padEnd(4)} ${row.name}${row.details ? ` — ${row.details}` : ""}`);
}

const failed = results.filter((row) => row.status === "FAIL").length;
const warned = results.filter((row) => row.status === "WARN").length;

console.log(`SUMMARY failed=${failed} warnings=${warned} total=${results.length}`);
process.exit(failed ? 1 : 0);
