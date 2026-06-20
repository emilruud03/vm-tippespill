export type SeedUser = {
  displayName: string;
  loginName: string;
  email: string;
  role: "user" | "admin";
  followedTeam?: string;
  championPrediction?: string;
  norwayPrediction?: string;
};

export const seedUsers: SeedUser[] = [
  {
    displayName: "Admin",
    loginName: "admin",
    email: "admin@vm-tipping.local",
    role: "admin"
  },
  {
    displayName: "Emil",
    loginName: "emil",
    email: "emil@vm-tipping.local",
    role: "user",
    followedTeam: "Spania",
    championPrediction: "Spania",
    norwayPrediction: "Semifinale"
  },
  {
    displayName: "Tuva",
    loginName: "tuva",
    email: "tuva@vm-tipping.local",
    role: "user",
    followedTeam: "Argentina",
    championPrediction: "Spania",
    norwayPrediction: "Runde av 32"
  },
  {
    displayName: "Vebjørn",
    loginName: "vebjorn",
    email: "vebjorn@vm-tipping.local",
    role: "user",
    followedTeam: "England",
    championPrediction: "England",
    norwayPrediction: "Runde av 32"
  },
  {
    displayName: "Bente",
    loginName: "bente",
    email: "bente@vm-tipping.local",
    role: "user",
    followedTeam: "Tyskland",
    championPrediction: "Spania"
  },
  {
    displayName: "Tiril",
    loginName: "tiril",
    email: "tiril@vm-tipping.local",
    role: "user",
    followedTeam: "Kroatia",
    championPrediction: "Frankrike",
    norwayPrediction: "Kvartfinale"
  },
  {
    displayName: "Sindre",
    loginName: "sindre",
    email: "sindre@vm-tipping.local",
    role: "user",
    followedTeam: "Portugal",
    championPrediction: "Portugal",
    norwayPrediction: "Semifinale"
  },
  {
    displayName: "Rune",
    loginName: "rune",
    email: "rune@vm-tipping.local",
    role: "user",
    followedTeam: "Frankrike",
    championPrediction: "Frankrike",
    norwayPrediction: "Kvartfinale"
  }
];
