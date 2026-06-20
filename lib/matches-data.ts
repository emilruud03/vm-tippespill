export type MatchData = {
  home_team: string;
  away_team: string;
  kickoff_at: string;
  stage: string;
  stadium: string;
  home_score?: number;
  away_score?: number;
};

export const matchesData: MatchData[] = [
  // Tyskland gruppe
  {
    home_team: "Tyskland",
    away_team: "Curaçao",
    kickoff_at: "2026-06-14T19:00:00Z",
    stage: "Gruppespill",
    stadium: "NRG Stadium, Houston",
    home_score: 7,
    away_score: 1
  },
  {
    home_team: "Tyskland",
    away_team: "Elfenbenskysten",
    kickoff_at: "2026-06-20T19:00:00Z",
    stage: "Gruppespill",
    stadium: "BMO Field, Toronto",
    home_score: 2,
    away_score: 1
  },
  {
    home_team: "Ecuador",
    away_team: "Tyskland",
    kickoff_at: "2026-06-25T20:00:00Z",
    stage: "Gruppespill",
    stadium: "MetLife Stadium, East Rutherford"
  },
  // Spania gruppe
  {
    home_team: "Spania",
    away_team: "Kapp Verde",
    kickoff_at: "2026-06-15T19:00:00Z",
    stage: "Gruppespill",
    stadium: "Mercedes-Benz Stadium, Atlanta",
    home_score: 0,
    away_score: 0
  },
  {
    home_team: "Spania",
    away_team: "Saudi Arabia",
    kickoff_at: "2026-06-21T16:00:00Z",
    stage: "Gruppespill",
    stadium: "Mercedes-Benz Stadium, Atlanta"
  },
  {
    home_team: "Uruguay",
    away_team: "Spania",
    kickoff_at: "2026-06-27T00:00:00Z",
    stage: "Gruppespill",
    stadium: "Estadio Akron, Zapopan"
  },
  // Frankrike gruppe
  {
    home_team: "Frankrike",
    away_team: "Senegal",
    kickoff_at: "2026-06-16T19:00:00Z",
    stage: "Gruppespill",
    stadium: "MetLife Stadium, New York/New Jersey",
    home_score: 3,
    away_score: 1
  },
  {
    home_team: "Frankrike",
    away_team: "Irak",
    kickoff_at: "2026-06-22T21:00:00Z",
    stage: "Gruppespill",
    stadium: "Lincoln Financial Field, Philadelphia"
  },
  {
    home_team: "Norge",
    away_team: "Frankrike",
    kickoff_at: "2026-06-26T19:00:00Z",
    stage: "Gruppespill",
    stadium: "Gillette Stadium, Boston"
  },
  // Argentina gruppe
  {
    home_team: "Argentina",
    away_team: "Algerie",
    kickoff_at: "2026-06-17T17:00:00Z",
    stage: "Gruppespill",
    stadium: "Arrowhead Stadium, Kansas City",
    home_score: 3,
    away_score: 0
  },
  {
    home_team: "Argentina",
    away_team: "Østerrike",
    kickoff_at: "2026-06-22T17:00:00Z",
    stage: "Gruppespill",
    stadium: "AT&T Stadium, Arlington"
  },
  {
    home_team: "Jordan",
    away_team: "Argentina",
    kickoff_at: "2026-06-28T02:00:00Z",
    stage: "Gruppespill",
    stadium: "AT&T Stadium, Arlington"
  },
  // Norge gruppe
  {
    home_team: "Irak",
    away_team: "Norge",
    kickoff_at: "2026-06-17T19:00:00Z",
    stage: "Gruppespill",
    stadium: "Gillette Stadium, Boston",
    home_score: 1,
    away_score: 4
  },
  {
    home_team: "Norge",
    away_team: "Senegal",
    kickoff_at: "2026-06-23T00:00:00Z",
    stage: "Gruppespill",
    stadium: "MetLife Stadium, New York/New Jersey"
  },
  // Kroatia gruppe
  {
    home_team: "England",
    away_team: "Kroatia",
    kickoff_at: "2026-06-17T17:00:00Z",
    stage: "Gruppespill",
    stadium: "AT&T Stadium, Arlington",
    home_score: 4,
    away_score: 2
  },
  {
    home_team: "Panama",
    away_team: "Kroatia",
    kickoff_at: "2026-06-23T23:00:00Z",
    stage: "Gruppespill",
    stadium: "BMO Field, Toronto"
  },
  {
    home_team: "Kroatia",
    away_team: "Ghana",
    kickoff_at: "2026-06-27T21:00:00Z",
    stage: "Gruppespill",
    stadium: "Lincoln Financial Field, Philadelphia"
  },
  // England gruppe
  {
    home_team: "England",
    away_team: "Ghana",
    kickoff_at: "2026-06-23T20:00:00Z",
    stage: "Gruppespill",
    stadium: "Gillette Stadium, Foxborough"
  },
  {
    home_team: "Panama",
    away_team: "England",
    kickoff_at: "2026-06-27T21:00:00Z",
    stage: "Gruppespill",
    stadium: "MetLife Stadium, East Rutherford"
  },
  // Portugal gruppe
  {
    home_team: "Portugal",
    away_team: "DR Congo",
    kickoff_at: "2026-06-17T17:00:00Z",
    stage: "Gruppespill",
    stadium: "NRG Stadium, Houston",
    home_score: 1,
    away_score: 1
  },
  {
    home_team: "Portugal",
    away_team: "Uzbekistan",
    kickoff_at: "2026-06-23T17:00:00Z",
    stage: "Gruppespill",
    stadium: "NRG Stadium, Houston"
  },
  {
    home_team: "Colombia",
    away_team: "Portugal",
    kickoff_at: "2026-06-27T23:30:00Z",
    stage: "Gruppespill",
    stadium: "Hard Rock Stadium, Miami Gardens"
  }
];
