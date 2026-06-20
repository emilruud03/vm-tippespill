import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { seedUsers } from "../lib/seed-data";
import { execSync } from "child_process";
import * as fs from "fs";
import * as path from "path";

// Load environment variables from .env.local
dotenv.config({ path: ".env.local" });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  throw new Error("Mangler NEXT_PUBLIC_SUPABASE_URL eller SUPABASE_SERVICE_ROLE_KEY.");
}

const adminPassword = process.env.DEFAULT_ADMIN_PASSWORD ?? "admin2026!";
const userPassword = process.env.DEFAULT_USER_PASSWORD ?? "vm2026!";

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function initializeSchema() {
  // Extract project reference from Supabase URL
  const urlMatch = supabaseUrl?.match(/https:\/\/([a-z0-9]+)\.supabase\.co/);
  if (!urlMatch) {
    throw new Error("Kunne ikke parse Supabase URL");
  }
  
  const projectRef = urlMatch[1];
  const databasePassword = process.env.DATABASE_PASSWORD;
  
  if (!databasePassword) {
    throw new Error("DATABASE_PASSWORD environment variable is required to initialize schema. Please set it in your .env.local file.");
  }
  
  try {
    console.log("◇ Attempting to apply database schema...");
    
    // Read schema file
    const schemaPath = path.join(process.cwd(), "supabase", "schema.sql");
    const schema = fs.readFileSync(schemaPath, "utf-8");
    
    // Use psql to execute the schema
    const psqlPath = "/opt/homebrew/opt/libpq/bin/psql";
    const tempSchemaFile = path.join(process.cwd(), ".schema-temp.sql");
    fs.writeFileSync(tempSchemaFile, schema);
    
    try {
      execSync(`PGPASSWORD="${databasePassword}" ${psqlPath} -h db.${projectRef}.supabase.co -U postgres -d postgres -f "${tempSchemaFile}"`, {
        stdio: "pipe",
        env: {
          ...process.env,
          PGPASSWORD: databasePassword
        }
      });
      console.log("✓ Database schema applied successfully");
    } finally {
      // Clean up temporary file
      if (fs.existsSync(tempSchemaFile)) {
        fs.unlinkSync(tempSchemaFile);
      }
    }
  } catch (error) {
    console.warn("⚠ Could not auto-apply database schema. You may need to apply it manually.");
    console.warn("\n📋 To apply the schema manually:");
    console.warn("1. Go to https://app.supabase.com/project/aqlvvgbwcsqmprgkvobf/sql/new");
    console.warn("2. Copy the contents of supabase/schema.sql");
    console.warn("3. Paste into the SQL editor and run");
    console.warn("4. Then run 'npm run seed' again\n");
    
    // Don't throw - let the seeding continue and fail on first table access if schema is missing
  }
}

async function findAuthUserByEmail(email: string) {
  let page = 1;

  while (true) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 });

    if (error) {
      throw error;
    }

    const match = data.users.find((user) => user.email?.toLowerCase() === email.toLowerCase());

    if (match) {
      return match;
    }

    if (data.users.length < 1000) {
      return null;
    }

    page += 1;
  }
}

async function upsertAuthUser(seedUser: (typeof seedUsers)[number]) {
  const password = seedUser.role === "admin" ? adminPassword : userPassword;
  const existing = await findAuthUserByEmail(seedUser.email);

  if (existing) {
    const { data, error } = await supabase.auth.admin.updateUserById(existing.id, {
      password,
      email_confirm: true,
      user_metadata: {
        display_name: seedUser.displayName,
        login_name: seedUser.loginName,
        role: seedUser.role
      }
    });

    if (error) {
      throw error;
    }

    return data.user;
  }

  const { data, error } = await supabase.auth.admin.createUser({
    email: seedUser.email,
    password,
    email_confirm: true,
    user_metadata: {
      display_name: seedUser.displayName,
      login_name: seedUser.loginName,
      role: seedUser.role
    }
  });

  if (error) {
    throw error;
  }

  return data.user;
}

async function main() {
  // Initialize schema first
  await initializeSchema();
  
  for (const seedUser of seedUsers) {
    const user = await upsertAuthUser(seedUser);

    if (!user) {
      throw new Error(`Klarte ikke å opprette ${seedUser.displayName}.`);
    }

    const { error: profileError } = await supabase.from("profiles").upsert(
      {
        id: user.id,
        email: seedUser.email,
        login_name: seedUser.loginName,
        display_name: seedUser.displayName,
        role: seedUser.role
      },
      { onConflict: "id" }
    );

    if (profileError) {
      throw profileError;
    }

    if (seedUser.role === "user") {
      const { error: participantError } = await supabase.from("participants").upsert(
        {
          user_id: user.id,
          followed_team: seedUser.followedTeam,
          champion_prediction: seedUser.championPrediction,
          norway_stage_prediction: seedUser.norwayPrediction
        },
        { onConflict: "user_id" }
      );

      if (participantError) {
        throw participantError;
      }
    }
  }

  const { data: existingSettings, error: settingsReadError } = await supabase
    .from("settings")
    .select("id")
    .limit(1);

  if (settingsReadError) {
    throw settingsReadError;
  }

  if (!existingSettings?.length) {
    const { error: settingsError } = await supabase.from("settings").insert({
      prediction_lock_minutes_before_kickoff: 60,
      global_bonus_lock_at: new Date().toISOString(),
      allow_norway_as_follow_team: false,
      allow_follow_team_changes: false
    });

    if (settingsError) {
      throw settingsError;
    }
  }

  console.log("Seed ferdig.");
  console.log(`Admin-passord: ${adminPassword}`);
  console.log(`Deltaker-passord: ${userPassword}`);
}

main().catch((error) => {
  // Check if error is about missing tables/schema
  const errorMessage = error?.message || error?.toString() || '';
  
  if (errorMessage.includes("Could not find the table") || errorMessage.includes("relation") || errorMessage.includes("does not exist")) {
    console.error("\n❌ Error: Database schema has not been applied yet.\n");
    console.error("📋 To apply the schema:");
    console.error("1. Open your Supabase project SQL editor:");
    console.error("   https://app.supabase.com/project/aqlvvgbwcsqmprgkvobf/sql/new\n");
    console.error("2. Create a new query and paste this command:");
    console.error("   cat supabase/schema.sql | pbcopy  # Then paste into the editor\n");
    console.error("3. Click 'Run' to execute the schema\n");
    console.error("4. Then run: npm run seed\n");
    console.error("Original error:", error);
  } else {
    console.error(error);
  }
  process.exit(1);
});
