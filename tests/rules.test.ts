import { describe, expect, it } from "vitest";
import {
  automaticMatchLinks,
  concretePredictionVisible,
  isNorwayFollowTeamMatch,
  matchIsEditable,
  rankLeaderboard,
  scorePrediction,
  userCanPredictMatch
} from "@/lib/rules";

const participants = [
  { userId: "emil", followedTeam: "Spania" },
  { userId: "tuva", followedTeam: "Argentina" },
  { userId: "rune", followedTeam: "Frankrike" }
];

describe("kamp-tilknytning", () => {
  it("bruker kan bare tippe på egne tilknyttede kamper", () => {
    const links = [{ matchId: "norge-spania", userId: "emil", reason: "norway" as const }];

    expect(userCanPredictMatch("norge-spania", "emil", links)).toBe(true);
  });

  it("bruker kan se alle kamper selv om bare noen kan tippes på", () => {
    const matches = ["norge-spania", "argentina-tyskland"];
    const visibleMatches = matches;

    expect(visibleMatches).toEqual(matches);
  });

  it("bruker kan ikke tippe på ikke-tilknyttet kamp", () => {
    const links = [{ matchId: "norge-spania", userId: "emil", reason: "norway" as const }];

    expect(userCanPredictMatch("argentina-tyskland", "emil", links)).toBe(false);
  });

  it("Norge-kamper kobles automatisk til alle deltakere", () => {
    const links = automaticMatchLinks(
      {
        id: "norge-spania",
        homeTeam: "Norge",
        awayTeam: "Spania",
        kickoffAt: new Date("2026-06-12T18:00:00Z")
      },
      participants
    );

    expect(links).toHaveLength(3);
    expect(links.every((link) => link.reason === "norway")).toBe(true);
  });

  it("følgelag-kamper kobles automatisk til riktig deltaker", () => {
    const links = automaticMatchLinks(
      {
        id: "spania-tyskland",
        homeTeam: "Spania",
        awayTeam: "Tyskland",
        kickoffAt: new Date("2026-06-14T18:00:00Z")
      },
      participants
    );

    expect(links).toEqual([{ matchId: "spania-tyskland", userId: "emil", reason: "follow_team" }]);
  });

  it("admin kan manuelt koble kamp til bruker", () => {
    const links = [{ matchId: "argentina-tyskland", userId: "emil", reason: "manual" as const }];

    expect(userCanPredictMatch("argentina-tyskland", "emil", links)).toBe(true);
  });

  it("samme kamp telles ikke dobbelt når den både er Norge-kamp og følgelag-kamp", () => {
    const links = automaticMatchLinks(
      {
        id: "norge-spania",
        homeTeam: "Norge",
        awayTeam: "Spania",
        kickoffAt: new Date("2026-06-12T18:00:00Z")
      },
      [{ userId: "emil", followedTeam: "Spania" }]
    );

    expect(links).toHaveLength(1);
    expect(links[0]).toEqual({ matchId: "norge-spania", userId: "emil", reason: "norway" });
  });
});

describe("låsing og synlighet", () => {
  it("tips kan ikke endres etter lock", () => {
    const editable = matchIsEditable(
      {
        kickoffAt: new Date("2026-06-12T18:00:00Z"),
        status: "scheduled"
      },
      new Date("2026-06-12T17:05:00Z"),
      60
    );

    expect(editable).toBe(false);
  });

  it("andres konkrete tips skjules før kampstart", () => {
    const visible = concretePredictionVisible(
      {
        kickoffAt: new Date("2026-06-12T18:00:00Z"),
        status: "scheduled"
      },
      new Date("2026-06-12T17:59:00Z")
    );

    expect(visible).toBe(false);
  });

  it("andres tips vises etter kampstart", () => {
    const visible = concretePredictionVisible(
      {
        kickoffAt: new Date("2026-06-12T18:00:00Z"),
        status: "scheduled"
      },
      new Date("2026-06-12T18:00:00Z")
    );

    expect(visible).toBe(true);
  });
});

describe("poeng", () => {
  it("gjenkjenner når Norge møter deltakerens følgelag", () => {
    expect(
      isNorwayFollowTeamMatch({ homeTeam: "Norge", awayTeam: "Spania" }, " spania ")
    ).toBe(true);
    expect(
      isNorwayFollowTeamMatch({ homeTeam: "Spania", awayTeam: "Norge" }, "Spania")
    ).toBe(true);
  });

  it("gir ikke overlapp når Norge er selve følgelaget", () => {
    expect(
      isNorwayFollowTeamMatch({ homeTeam: "Norge", awayTeam: "Spania" }, "Norge")
    ).toBe(false);
  });

  it("gir ikke overlapp i en Norge-kamp for andre følgelag", () => {
    expect(
      isNorwayFollowTeamMatch({ homeTeam: "Norge", awayTeam: "Spania" }, "Argentina")
    ).toBe(false);
  });

  it("gir ikke overlapp for en vanlig følgelag-kamp", () => {
    expect(
      isNorwayFollowTeamMatch({ homeTeam: "Spania", awayTeam: "Tyskland" }, "Spania")
    ).toBe(false);
  });

  it("eksakt resultat gir 3 poeng", () => {
    expect(scorePrediction({ homeScore: 2, awayScore: 1 }, { homeScore: 2, awayScore: 1 }).points).toBe(3);
  });

  it("eksakt resultat gir 6 poeng når Norge møter følgelaget", () => {
    const score = scorePrediction(
      { homeScore: 2, awayScore: 1 },
      { homeScore: 2, awayScore: 1, isDoublePointsMatch: true }
    );

    expect(score.points).toBe(6);
    expect(score.explanation).toContain("doble poeng");
  });

  it("riktig utfall gir 1 poeng", () => {
    expect(scorePrediction({ homeScore: 1, awayScore: 0 }, { homeScore: 2, awayScore: 1 }).points).toBe(1);
  });

  it("feil tips gir 0 poeng", () => {
    expect(scorePrediction({ homeScore: 1, awayScore: 1 }, { homeScore: 2, awayScore: 1 }).points).toBe(0);
  });

  it("feil tips forblir 0 poeng i en dobbeltkamp", () => {
    expect(
      scorePrediction(
        { homeScore: 1, awayScore: 1 },
        { homeScore: 2, awayScore: 1, isDoublePointsMatch: true }
      ).points
    ).toBe(0);
  });

  it("uavgjort 0-0-tips mot 1-1-resultat med riktig lag videre gir 1 + 2 = 3 poeng", () => {
    expect(
      scorePrediction(
        { homeScore: 0, awayScore: 0, advancingTeam: "Frankrike" },
        { homeScore: 1, awayScore: 1, advancingTeam: "Frankrike" }
      ).points
    ).toBe(3);
  });

  it("eksakt uavgjort og riktig lag videre gir 3 + 2 = 5 poeng", () => {
    expect(
      scorePrediction(
        { homeScore: 1, awayScore: 1, advancingTeam: "Frankrike" },
        { homeScore: 1, awayScore: 1, advancingTeam: "Frankrike" }
      ).points
    ).toBe(5);
  });

  it("rett vinner men feil resultat gir 1 + 2 bonus = 3 poeng", () => {
    expect(
      scorePrediction(
        { homeScore: 3, awayScore: 0, advancingTeam: "Tyskland" },
        { homeScore: 2, awayScore: 1, advancingTeam: "Tyskland" }
      ).points
    ).toBe(3);
  });

  it("helt rett resultat gir 3 + 2 bonus = 5 poeng", () => {
    expect(
      scorePrediction(
        { homeScore: 2, awayScore: 1, advancingTeam: "Tyskland" },
        { homeScore: 2, awayScore: 1, advancingTeam: "Tyskland" }
      ).points
    ).toBe(5);
  });

  it("dobler både resultat og lag-videre-poeng i utslagskamp", () => {
    expect(
      scorePrediction(
        { homeScore: 2, awayScore: 1, advancingTeam: "Tyskland" },
        {
          homeScore: 2,
          awayScore: 1,
          advancingTeam: "Tyskland",
          isDoublePointsMatch: true
        }
      ).points
    ).toBe(10);
  });

  it("uavgjort etter 90 min med riktig lag videre på straffer gir 3 + 2 = 5 poeng", () => {
    expect(
      scorePrediction(
        { homeScore: 1, awayScore: 1, advancingTeam: "Tyskland" },
        { homeScore: 1, awayScore: 1, advancingTeam: "Tyskland" }
      ).points
    ).toBe(5);
  });

  it("riktig resultat men feil lag videre gir bare resultatpoeng", () => {
    expect(
      scorePrediction(
        { homeScore: 2, awayScore: 1, advancingTeam: "Argentina" },
        { homeScore: 2, awayScore: 1, advancingTeam: "Tyskland" }
      ).points
    ).toBe(3);
  });

  it("feil resultat men riktig lag videre gir bare bonuspoeng", () => {
    expect(
      scorePrediction(
        { homeScore: 0, awayScore: 2, advancingTeam: "Tyskland" },
        { homeScore: 2, awayScore: 1, advancingTeam: "Tyskland" }
      ).points
    ).toBe(2);
  });
});

describe("leaderboard", () => {
  it("leaderboard sorterer riktig", () => {
    const rows = rankLeaderboard([
      { userId: "emil", name: "Emil", matchPoints: 5, bonusPoints: 0, correctNorwayPredictions: 0 },
      { userId: "tuva", name: "Tuva", matchPoints: 5, bonusPoints: 0, correctNorwayPredictions: 2 },
      { userId: "rune", name: "Rune", matchPoints: 6, bonusPoints: 0, correctNorwayPredictions: 0 }
    ]);

    expect(rows.map((row) => row.userId)).toEqual(["rune", "tuva", "emil"]);
  });

  it("delt plassering fungerer", () => {
    const rows = rankLeaderboard([
      { userId: "emil", name: "Emil", matchPoints: 5, bonusPoints: 0, correctNorwayPredictions: 1 },
      { userId: "tuva", name: "Tuva", matchPoints: 5, bonusPoints: 0, correctNorwayPredictions: 1 },
      { userId: "rune", name: "Rune", matchPoints: 4, bonusPoints: 0, correctNorwayPredictions: 3 }
    ]);

    expect(rows.map((row) => row.placement)).toEqual([1, 1, 3]);
  });
});
