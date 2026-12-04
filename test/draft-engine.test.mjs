import test from "node:test";
import assert from "node:assert/strict";
import { buildFallbackChampions } from "../docs/lib/pro-meta.js";
import {
  DRAFT_STEPS,
  createSeries,
  applyDraftAction,
  undoDraftAction,
  advanceToNextGame,
  getFearlessLockouts,
  evaluateTeamComp,
  computeRoleCliffs,
  computeDraftWinProbability,
  recommendNextActions,
  buildSampleBo5Game3Series,
} from "../docs/lib/draft-engine.js";
import {
  BENCHMARK_DOSSIERS,
  parseGridOrScrimJson,
  generateHowToWinInsights,
  SAMPLE_GRID_SERIES_JSON,
} from "../docs/lib/scouting-engine.js";

const champions = buildFallbackChampions("16.23.1");
const champById = new Map(champions.map((c) => [c.id, c]));

test("20-step official tournament draft enforces uniqueness and supports undo", () => {
  assert.equal(DRAFT_STEPS.length, 20);
  let s = createSeries({ format: "Bo5", fearlessMode: "hard" });
  s = applyDraftAction(s, "Skarner"); // BB1
  s = applyDraftAction(s, "Vi"); // RB1
  assert.equal(s.games[0].blueBans[0], "Skarner");
  assert.equal(s.games[0].redBans[0], "Vi");
  assert.equal(s.games[0].stepIndex, 2);

  assert.throws(() => applyDraftAction(s, "Skarner"), /already picked, banned, or Fearless-locked/);

  s = undoDraftAction(s);
  assert.equal(s.games[0].redBans[0], null);
  assert.equal(s.games[0].stepIndex, 1);

  const nextSeries = advanceToNextGame(s, "blue", true);
  assert.equal(nextSeries.games.length, 2);
  assert.equal(nextSeries.games[1].blueTeam, s.games[0].redTeam);
});

test("Hard Fearless locks all 20 prior picks in Game 3 while Soft Fearless locks only acting team's picks", () => {
  const sample = buildSampleBo5Game3Series();
  const hardLocks = getFearlessLockouts(sample, 2);
  assert.equal(hardLocks.size, 20);
  assert.ok(hardLocks.has("KSante"));
  assert.ok(hardLocks.has("Nautilus"));

  // Cannot pick a Game 1 champion in Game 3 under Hard Fearless
  assert.throws(() => applyDraftAction(sample, "KSante"), /Fearless-locked/);

  // Soft Fearless only locks acting team's (Cloud9 Kia's) own prior picks (10 champions)
  const softSeries = { ...structuredClone(sample), fearlessMode: "soft" };
  const softLocks = getFearlessLockouts(softSeries, 2);
  assert.equal(softLocks.size, 10);
  assert.ok(softLocks.has("KSante")); // C9 G1 pick
  assert.ok(!softLocks.has("Ambessa")); // FLY G1 pick
});

test("evaluateTeamComp detects heavy AD imbalance and calculates power curves", () => {
  const heavyAd = evaluateTeamComp(["Jayce", "Vi", "Yone", "Varus", "Pyke"], champById);
  assert.equal(heavyAd.count, 5);
  assert.ok(heavyAd.damage.adPct >= 80);
  assert.ok(heavyAd.damage.warning && heavyAd.damage.warning.includes("Heavy AD"));

  const balanced = evaluateTeamComp(["KSante", "Sejuani", "Orianna", "Varus", "Rell"], champById);
  assert.equal(balanced.damage.warning, null);
  assert.equal(balanced.identity, "Hard Engage Teamfight");
  assert.equal(balanced.openRoles.length, 0);
});

test("Role Cliff detector and Recommendation Engine flag depleted roles and prioritize context-fit picks", () => {
  const sample = buildSampleBo5Game3Series();
  const cliffs = computeRoleCliffs(sample, champions);
  assert.equal(cliffs.length, 5);
  const supCliff = cliffs.find((c) => c.role === "SUP");
  assert.ok(supCliff.burnedFearlessCount >= 4);

  const flyDossier = BENCHMARK_DOSSIERS.find((d) => d.id === "flyquest-lta");
  const rec = recommendNextActions({ series: sample, champions, champById, opponentDossier: flyDossier });
  assert.equal(rec.complete, false);
  assert.equal(rec.step.code, "B2");
  assert.equal(rec.recommendations.length, 5);
  // None of the recommendations should be Fearless-locked or already picked/banned
  const locks = getFearlessLockouts(sample, 2);
  for (const r of rec.recommendations) {
    assert.ok(!locks.has(r.championId));
  }
});

test("parseGridOrScrimJson converts GRID Series State JSON into a full scouting dossier", () => {
  const dossier = parseGridOrScrimJson(SAMPLE_GRID_SERIES_JSON, "Shopify Rebellion");
  assert.equal(dossier.teamName, "Shopify Rebellion");
  assert.equal(dossier.sampleSize, 3);
  assert.equal(dossier.record.wins, 2);
  assert.equal(dossier.sideSplits.blue.winRate, 100);
  assert.ok(dossier.priorityThreats.length >= 3);
  assert.equal(dossier.rosterPools.length, 5);
});

test("computeDraftWinProbability calculates live odds and winrateDelta for top recommendations", () => {
  const sample = buildSampleBo5Game3Series();
  const flyDossier = BENCHMARK_DOSSIERS.find((d) => d.id === "flyquest-lta");
  const prob = computeDraftWinProbability({ series: sample, champById, opponentDossier: flyDossier });
  assert.ok(prob.bluePct >= 28 && prob.bluePct <= 72);
  assert.equal(Number((prob.bluePct + prob.redPct).toFixed(1)), 100);

  const rec = recommendNextActions({ series: sample, champions, champById, opponentDossier: flyDossier });
  assert.equal(rec.recommendations.length, 5);
  for (const r of rec.recommendations) {
    assert.equal(typeof r.winrateDelta, "number");
  }
});

test("generateHowToWinInsights builds 3 quantified counter-strategies cross-referenced with Fearless lockouts", () => {
  const sample = buildSampleBo5Game3Series();
  const locks = new Set(getFearlessLockouts(sample, 2).keys());
  const flyDossier = BENCHMARK_DOSSIERS.find((d) => d.id === "flyquest-lta");
  const insights = generateHowToWinInsights(flyDossier, locks, 3);
  assert.equal(insights.length, 3);
  assert.ok(insights[0].detail.includes("FLY"));
  assert.ok(insights.some((i) => i.tag.includes("FEARLESS G3 PINCH")));
});

test("parseGridOrScrimJson natively parses official Cloud9 GRID Event Feed JSON Lines (.jsonl)", () => {
  const line1 = JSON.stringify({
    sequenceNumber: 1,
    events: [{ type: "grid-started-feed", includesFullState: false }],
  });
  const line2 = JSON.stringify({
    sequenceNumber: 2,
    events: [{ type: "series-ended-series", includesFullState: true, seriesState: SAMPLE_GRID_SERIES_JSON.seriesState }],
  });
  const dossier = parseGridOrScrimJson(`${line1}\n${line2}`, "Shopify Rebellion");
  assert.equal(dossier.teamName, "Shopify Rebellion");
  assert.equal(dossier.sampleSize, 3);
  assert.equal(dossier.record.wins, 2);
});

test("parseGridOrScrimJson extracts official Cloud9 GRID draftActions bans, objectives[] array, firstKill & GD@15", () => {
  const at15 = JSON.stringify({
    sequenceNumber: 120,
    events: [
      {
        type: "player-purchased-item",
        includesFullState: false,
        seriesState: {
          games: [
            {
              id: "g-real-1",
              clock: { currentSeconds: 905 },
              teams: [
                { id: "47351", name: "Cloud9 Kia", totalMoneyEarned: 24162 },
                { id: "54198", name: "LYON", totalMoneyEarned: 22942 },
              ],
            },
          ],
        },
      },
    ],
  });
  const finalState = JSON.stringify({
    sequenceNumber: 400,
    events: [
      {
        type: "series-ended-series",
        includesFullState: true,
        seriesState: {
          valid: true,
          games: [
            {
              id: "g-real-1",
              duration: "PT29M58.019S",
              clock: { currentSeconds: 1798 },
              draftActions: [
                { type: "ban", drafter: { id: "54198" }, draftable: { name: "K'Sante" } },
                { type: "ban", drafter: { id: "47351" }, draftable: { name: "Skarner" } },
              ],
              teams: [
                {
                  id: "47351",
                  name: "Cloud9 Kia",
                  side: "red",
                  won: true,
                  firstKill: true,
                  moneyDifference: 14686,
                  objectives: [
                    { type: "slayVoidGrub", completionCount: 4, completedFirst: true },
                    { type: "destroyTower", completionCount: 11, completedFirst: true },
                    { type: "slayOceanDrake", completionCount: 1, completedFirst: true },
                    { type: "slayBaron", completionCount: 1, completedFirst: true },
                  ],
                  players: [
                    { name: "Thanatos", character: { name: "Jayce" } },
                    { name: "Blaber", character: { name: "Vi" } },
                    { name: "Loki", character: { name: "Azir" } },
                    { name: "Zven", character: { name: "Varus" } },
                    { name: "Vulcan", character: { name: "Rakan" } },
                  ],
                },
                {
                  id: "54198",
                  name: "LYON",
                  side: "blue",
                  won: false,
                  firstKill: false,
                  moneyDifference: -14686,
                  objectives: [{ type: "slayVoidGrub", completionCount: 2, completedFirst: false }],
                  players: [
                    { name: "Licorice", character: { name: "Gnar" } },
                    { name: "Oddielan", character: { name: "Viego" } },
                    { name: "Saint", character: { name: "Orianna" } },
                    { name: "Hena", character: { name: "Ezreal" } },
                    { name: "Lyonz", character: { name: "Rell" } },
                  ],
                },
              ],
            },
          ],
        },
      },
    ],
  });

  const dossier = parseGridOrScrimJson(`${at15}\n${finalState}`, "Cloud9 Kia");
  assert.equal(dossier.teamName, "Cloud9 Kia");
  assert.equal(dossier.sampleSize, 1);
  assert.equal(dossier.record.winRate, 100);
  assert.equal(dossier.macroMetrics.gd15, 1220);
  assert.equal(dossier.macroMetrics.voidgrubsAvg, 4);
  assert.equal(dossier.macroMetrics.firstBloodPct, 100);
  assert.equal(dossier.macroMetrics.firstTowerPct, 100);
  assert.equal(dossier.macroMetrics.firstDragonPct, 100);
  assert.equal(dossier.macroMetrics.baronControlPct, 100);
  assert.ok(dossier.priorityThreats.some((t) => t.championId === "KSante" && t.banRate === 100));
});
