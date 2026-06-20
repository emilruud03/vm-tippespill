export type PredictionData = {
  loginName: string;
  displayName: string;
  homeTeam: string;
  awayTeam: string;
  predictedHomeScore: number;
  predictedAwayScore: number;
};

export const predictionsData: PredictionData[] = [
  // Bente
  {
    loginName: "bente",
    displayName: "Bente",
    homeTeam: "Tyskland",
    awayTeam: "Curaçao",
    predictedHomeScore: 3,
    predictedAwayScore: 0
  },
  {
    loginName: "bente",
    displayName: "Bente",
    homeTeam: "Tyskland",
    awayTeam: "Elfenbenskysten",
    predictedHomeScore: 3,
    predictedAwayScore: 1
  },
  {
    loginName: "bente",
    displayName: "Bente",
    homeTeam: "Irak",
    awayTeam: "Norge",
    predictedHomeScore: 0,
    predictedAwayScore: 3
  },
  // Emil
  {
    loginName: "emil",
    displayName: "Emil",
    homeTeam: "Spania",
    awayTeam: "Kapp Verde",
    predictedHomeScore: 4,
    predictedAwayScore: 0
  },
  {
    loginName: "emil",
    displayName: "Emil",
    homeTeam: "Irak",
    awayTeam: "Norge",
    predictedHomeScore: 0,
    predictedAwayScore: 2
  },
  // Rune
  {
    loginName: "rune",
    displayName: "Rune",
    homeTeam: "Frankrike",
    awayTeam: "Senegal",
    predictedHomeScore: 2,
    predictedAwayScore: 1
  },
  {
    loginName: "rune",
    displayName: "Rune",
    homeTeam: "Irak",
    awayTeam: "Norge",
    predictedHomeScore: 0,
    predictedAwayScore: 2
  },
  // Tiril
  {
    loginName: "tiril",
    displayName: "Tiril",
    homeTeam: "Irak",
    awayTeam: "Norge",
    predictedHomeScore: 1,
    predictedAwayScore: 2
  },
  {
    loginName: "tiril",
    displayName: "Tiril",
    homeTeam: "England",
    awayTeam: "Kroatia",
    predictedHomeScore: 2,
    predictedAwayScore: 1
  },
  // Sindre
  {
    loginName: "sindre",
    displayName: "Sindre",
    homeTeam: "Irak",
    awayTeam: "Norge",
    predictedHomeScore: 1,
    predictedAwayScore: 3
  },
  {
    loginName: "sindre",
    displayName: "Sindre",
    homeTeam: "Portugal",
    awayTeam: "DR Congo",
    predictedHomeScore: 2,
    predictedAwayScore: 0
  },
  // Vebjørn
  {
    loginName: "vebjorn",
    displayName: "Vebjørn",
    homeTeam: "Irak",
    awayTeam: "Norge",
    predictedHomeScore: 0,
    predictedAwayScore: 5
  },
  {
    loginName: "vebjorn",
    displayName: "Vebjørn",
    homeTeam: "England",
    awayTeam: "Kroatia",
    predictedHomeScore: 2,
    predictedAwayScore: 1
  },
  // Tuva
  {
    loginName: "tuva",
    displayName: "Tuva",
    homeTeam: "Irak",
    awayTeam: "Norge",
    predictedHomeScore: 0,
    predictedAwayScore: 4
  },
  {
    loginName: "tuva",
    displayName: "Tuva",
    homeTeam: "Argentina",
    awayTeam: "Algerie",
    predictedHomeScore: 2,
    predictedAwayScore: 0
  }
];
