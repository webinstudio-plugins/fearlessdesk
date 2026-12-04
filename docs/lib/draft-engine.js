// Deterministic Pro League of Legends Fearless Draft Engine (Bo1 / Bo3 / Bo5)
// Supports Official 20-Step Tournament Order, Hard/Soft/Standard Fearless Lockout Vault,
// Role Cliff Depletion Detector, Comp Identity Diagnostics & Context-Aware Pick/Ban Recommendations.

import { ROLES } from "./pro-meta.js";

export const DRAFT_STEPS = [
  // Ban Phase 1
  { index: 0, side: "blue", type: "ban", slot: 0, code: "BB1", phase: "Ban Phase 1" },
  { index: 1, side: "red", type: "ban", slot: 0, code: "RB1", phase: "Ban Phase 1" },
  { index: 2, side: "blue", type: "ban", slot: 1, code: "BB2", phase: "Ban Phase 1" },
  { index: 3, side: "red", type: "ban", slot: 1, code: "RB2", phase: "Ban Phase 1" },
  { index: 4, side: "blue", type: "ban", slot: 2, code: "BB3", phase: "Ban Phase 1" },
  { index: 5, side: "red", type: "ban", slot: 2, code: "RB3", phase: "Ban Phase 1" },
  // Pick Phase 1
  { index: 6, side: "blue", type: "pick", slot: 0, code: "B1", phase: "Pick Phase 1" },
  { index: 7, side: "red", type: "pick", slot: 0, code: "R1", phase: "Pick Phase 1" },
  { index: 8, side: "red", type: "pick", slot: 1, code: "R2", phase: "Pick Phase 1" },
  { index: 9, side: "blue", type: "pick", slot: 1, code: "B2", phase: "Pick Phase 1" },
  { index: 10, side: "blue", type: "pick", slot: 2, code: "B3", phase: "Pick Phase 1" },
  { index: 11, side: "red", type: "pick", slot: 2, code: "R3", phase: "Pick Phase 1" },
  // Ban Phase 2
  { index: 12, side: "red", type: "ban", slot: 3, code: "RB4", phase: "Ban Phase 2" },
  { index: 13, side: "blue", type: "ban", slot: 3, code: "BB4", phase: "Ban Phase 2" },
  { index: 14, side: "red", type: "ban", slot: 4, code: "RB5", phase: "Ban Phase 2" },
  { index: 15, side: "blue", type: "ban", slot: 4, code: "BB5", phase: "Ban Phase 2" },
  // Pick Phase 2
  { index: 16, side: "red", type: "pick", slot: 3, code: "R4", phase: "Pick Phase 2" },
  { index: 17, side: "blue", type: "pick", slot: 3, code: "B4", phase: "Pick Phase 2" },
  { index: 18, side: "blue", type: "pick", slot: 4, code: "B5", phase: "Pick Phase 2" },
  { index: 19, side: "red", type: "pick", slot: 4, code: "R5", phase: "Pick Phase 2" },
];

export function createEmptyGame(gameNumber = 1, blueTeam = "Cloud9 Kia", redTeam = "FlyQuest") {
  return {
    gameNumber,
    blueTeam,
    redTeam,
    blueBans: [null, null, null, null, null],
    redBans: [null, null, null, null, null],
    bluePicks: [null, null, null, null, null],
    redPicks: [null, null, null, null, null],
    stepIndex: 0,
    winner: null, // 'blue' | 'red' | null
    notes: "",
  };
}

export function createSeries({
  format = "Bo5", // 'Bo1' | 'Bo3' | 'Bo5'
  fearlessMode = "hard", // 'hard' | 'soft' | 'standard'
  ourTeam = "Cloud9 Kia",
  opponentTeam = "FlyQuest",
  ourSideGame1 = "blue",
} = {}) {
  const maxGames = format === "Bo1" ? 1 : format === "Bo3" ? 3 : 5;
  const blueTeam = ourSideGame1 === "blue" ? ourTeam : opponentTeam;
  const redTeam = ourSideGame1 === "blue" ? opponentTeam : ourTeam;
  return {
    id: `series_${Date.now().toString(36)}`,
    format,
    maxGames,
    fearlessMode,
    ourTeam,
    opponentTeam,
    activeGameIndex: 0,
    games: [createEmptyGame(1, blueTeam, redTeam)],
  };
}

/**
 * Computes all champions locked by Fearless Draft rules before the target gameIndex.
 * Returns Map<champId, { gameNumber, team, side, reason }>
 */
export function getFearlessLockouts(series, targetGameIndex = series.activeGameIndex) {
  const locked = new Map();
  if (series.fearlessMode === "standard") return locked;

  const currentGame = series.games[targetGameIndex];
  const currentStep = DRAFT_STEPS[currentGame?.stepIndex ?? 0];
  const actingTeam =
    currentGame && currentStep
      ? currentStep.side === "blue"
        ? currentGame.blueTeam
        : currentGame.redTeam
      : null;

  for (let i = 0; i < targetGameIndex; i++) {
    const g = series.games[i];
    if (!g) continue;
    for (const champId of g.bluePicks) {
      if (!champId) continue;
      if (series.fearlessMode === "hard" || (series.fearlessMode === "soft" && g.blueTeam === actingTeam)) {
        locked.set(champId, {
          gameNumber: g.gameNumber,
          team: g.blueTeam,
          side: "blue",
          mode: series.fearlessMode,
        });
      }
    }
    for (const champId of g.redPicks) {
      if (!champId) continue;
      if (series.fearlessMode === "hard" || (series.fearlessMode === "soft" && g.redTeam === actingTeam)) {
        locked.set(champId, {
          gameNumber: g.gameNumber,
          team: g.redTeam,
          side: "red",
          mode: series.fearlessMode,
        });
      }
    }
  }
  return locked;
}

export function getUnavailableInGame(series, gameIndex = series.activeGameIndex) {
  const g = series.games[gameIndex];
  const set = new Set();
  if (!g) return set;
  for (const id of [...g.blueBans, ...g.redBans, ...g.bluePicks, ...g.redPicks]) {
    if (id) set.add(id);
  }
  const locked = getFearlessLockouts(series, gameIndex);
  for (const id of locked.keys()) set.add(id);
  return set;
}

export function applyDraftAction(series, champId) {
  const g = series.games[series.activeGameIndex];
  if (!g) throw new Error("No active game");
  if (g.stepIndex >= DRAFT_STEPS.length) throw new Error("Draft for this game is already complete");

  const step = DRAFT_STEPS[g.stepIndex];
  const unavailable = getUnavailableInGame(series, series.activeGameIndex);
  // In pro Fearless, teams cannot pick OR ban an already-used/locked champion in the same game
  if (unavailable.has(champId)) {
    throw new Error(`${champId} is already picked, banned, or Fearless-locked`);
  }

  const next = structuredClone(series);
  const ng = next.games[next.activeGameIndex];
  if (step.type === "ban") {
    if (step.side === "blue") ng.blueBans[step.slot] = champId;
    else ng.redBans[step.slot] = champId;
  } else {
    if (step.side === "blue") ng.bluePicks[step.slot] = champId;
    else ng.redPicks[step.slot] = champId;
  }
  ng.stepIndex += 1;
  return next;
}

export function undoDraftAction(series) {
  const g = series.games[series.activeGameIndex];
  if (!g || g.stepIndex <= 0) return series;
  const next = structuredClone(series);
  const ng = next.games[next.activeGameIndex];
  ng.stepIndex -= 1;
  const step = DRAFT_STEPS[ng.stepIndex];
  if (step.type === "ban") {
    if (step.side === "blue") ng.blueBans[step.slot] = null;
    else ng.redBans[step.slot] = null;
  } else {
    if (step.side === "blue") ng.bluePicks[step.slot] = null;
    else ng.redPicks[step.slot] = null;
  }
  return next;
}

export function advanceToNextGame(series, winnerSide = "blue", swapSides = true) {
  const next = structuredClone(series);
  const curr = next.games[next.activeGameIndex];
  if (curr) curr.winner = winnerSide;

  if (next.games.length >= next.maxGames) {
    return next;
  }
  const nextNum = next.games.length + 1;
  const nextBlue = swapSides ? curr.redTeam : curr.blueTeam;
  const nextRed = swapSides ? curr.blueTeam : curr.redTeam;
  next.games.push(createEmptyGame(nextNum, nextBlue, nextRed));
  next.activeGameIndex = next.games.length - 1;
  return next;
}

export function getSeriesScore(series) {
  let ourWins = 0;
  let oppWins = 0;
  for (const g of series.games) {
    if (!g.winner) continue;
    const winTeam = g.winner === "blue" ? g.blueTeam : g.redTeam;
    if (winTeam === series.ourTeam) ourWins += 1;
    else oppWins += 1;
  }
  return { ourWins, oppWins };
}

/**
 * Assigns picked champions to unique roles greedily (preferring single-role champions first).
 */
export function inferFilledRoles(pickIds, champById) {
  const filled = new Map(); // role -> champId
  const champs = pickIds.filter(Boolean).map((id) => champById.get(id)).filter(Boolean);
  // Assign single-role specialists first so flex picks fill remaining gaps
  const ordered = [...champs].sort((a, b) => a.roles.length - b.roles.length);
  for (const ch of ordered) {
    const open = ch.roles.find((r) => !filled.has(r));
    if (open) {
      filled.set(open, ch.id);
    } else {
      const any = ROLES.find((r) => !filled.has(r));
      if (any) filled.set(any, ch.id);
    }
  }
  return filled;
}

export function evaluateTeamComp(pickIds, champById) {
  const champs = pickIds.filter(Boolean).map((id) => champById.get(id)).filter(Boolean);
  if (!champs.length) {
    return {
      count: 0,
      damage: { adPct: 0, apPct: 0, mixedPct: 0, warning: null },
      traits: { engage: 0, frontline: 0, waveclear: 0, pick: 0, peel: 0, scaling: 0 },
      curve: { early: 0, mid: 0, late: 0 },
      identity: "Awaiting Picks",
      filledRoles: [],
      openRoles: [...ROLES],
      flexCount: 0,
    };
  }

  let adWeight = 0;
  let apWeight = 0;
  let mixedCount = 0;
  for (const c of champs) {
    if (c.dmg === "AD") adWeight += 1;
    else if (c.dmg === "AP") apWeight += 1;
    else {
      adWeight += 0.5;
      apWeight += 0.5;
      mixedCount += 1;
    }
  }
  const adPct = Math.round((adWeight / champs.length) * 100);
  const apPct = 100 - adPct;
  const mixedPct = Math.round((mixedCount / champs.length) * 100);

  let warning = null;
  if (champs.length >= 3 && adPct >= 80) warning = `Heavy AD (${adPct}%) — vulnerable to Steelcaps & Armor stacking`;
  else if (champs.length >= 3 && apPct >= 80) warning = `Heavy AP (${apPct}%) — vulnerable to Mercury's & MR stacking`;

  const avg = (fn) => Math.round(champs.reduce((s, c) => s + fn(c), 0) / champs.length);
  const traits = {
    engage: avg((c) => c.traits.engage),
    frontline: avg((c) => c.traits.frontline),
    waveclear: avg((c) => c.traits.waveclear),
    pick: avg((c) => c.traits.pick),
    peel: avg((c) => c.traits.peel),
    scaling: avg((c) => c.traits.scaling),
  };
  const curve = {
    early: avg((c) => c.curve.early),
    mid: avg((c) => c.curve.mid),
    late: avg((c) => c.curve.late),
  };

  let identity = "Balanced Flex Comp";
  if (traits.engage >= 78 && traits.frontline >= 66) identity = "Hard Engage Teamfight";
  else if (curve.late >= 85 && traits.scaling >= 84) identity = "Late-Game Scaling Front-to-Back";
  else if (curve.early >= 84 && traits.pick >= 76) identity = "Early Tempo & Pick Skirmish";
  else if (traits.waveclear >= 84 && traits.peel >= 68) identity = "Siege & Control Zone";
  else if (traits.pick >= 80) identity = "Dive & Side-Lane Pick";

  if (!warning && champs.length >= 4 && traits.frontline < 46) {
    warning = "Low Frontline — high execution risk contesting neutral objectives";
  } else if (!warning && champs.length >= 4 && traits.engage < 56) {
    warning = "Limited Primary Engage — reliant on counter-engage or poke setup";
  }

  const filledMap = inferFilledRoles(pickIds, champById);
  const openRoles = ROLES.filter((r) => !filledMap.has(r));

  return {
    count: champs.length,
    damage: { adPct, apPct, mixedPct, warning },
    traits,
    curve,
    identity,
    filledRoles: [...filledMap.entries()].map(([role, champId]) => ({ role, champId })),
    openRoles,
    flexCount: champs.filter((c) => c.isFlex).length,
  };
}

/**
 * Fearless Role-Cliff Detector: measures S/A-tier pool depletion per role across prior games + current game.
 */
export function computeRoleCliffs(series, champions) {
  const unavailable = getUnavailableInGame(series, series.activeGameIndex);
  const lockedMap = getFearlessLockouts(series, series.activeGameIndex);

  return ROLES.map((role) => {
    const metaPool = champions.filter((c) => (c.tier === "S" || c.tier === "A") && c.roles.includes(role));
    const burnedFearless = metaPool.filter((c) => lockedMap.has(c.id));
    const unavailableNow = metaPool.filter((c) => unavailable.has(c.id));
    const remaining = metaPool.filter((c) => !unavailable.has(c.id));
    const remainingSTier = remaining.filter((c) => c.tier === "S");
    const depletionPct = metaPool.length ? Math.round((unavailableNow.length / metaPool.length) * 100) : 0;

    let severity = "HEALTHY";
    if (remainingSTier.length <= 2 || depletionPct >= 48) severity = "CRITICAL";
    else if (remainingSTier.length <= 4 || depletionPct >= 28) severity = "PINCHED";

    return {
      role,
      totalMeta: metaPool.length,
      burnedFearlessCount: burnedFearless.length,
      unavailableCount: unavailableNow.length,
      remainingMetaCount: remaining.length,
      remainingSTierCount: remainingSTier.length,
      depletionPct,
      severity,
      topRemaining: remaining.slice(0, 4).map((c) => c.id),
      alertText:
        severity === "CRITICAL"
          ? `${role} cliff: ${unavailableNow.length}/${metaPool.length} S/A picks gone (${remainingSTier.length} S-tier left) — high ban-pinch leverage.`
          : severity === "PINCHED"
          ? `${role} narrowing: ${remainingSTier.length} S-tier options left; monitor Phase 2 bans.`
          : `${role} pool stable (${remaining.length} S/A options open).`,
    };
  });
}

/**
 * Real-Time Deterministic Draft Win Probability Model (Blue vs Red).
 * Evaluates pro side prior, tier & flex value, comp synergy/damage balance, and opponent threat denial.
 */
export function computeDraftWinProbability({ series, champById, opponentDossier = null }) {
  const g = series.games[series.activeGameIndex];
  if (!g) {
    return { bluePct: 50.0, redPct: 50.0, favoredSide: "even", factors: [] };
  }

  let blueScore = 51.4; // Pro competitive Blue-side baseline
  const factors = [];

  // 1) Side split calibration from linked opponent dossier
  if (opponentDossier?.sideSplits) {
    const oppIsBlue = g.blueTeam.toLowerCase() === opponentDossier.teamName.toLowerCase();
    const blueSplit = opponentDossier.sideSplits.blue?.winRate ?? 52;
    const redSplit = opponentDossier.sideSplits.red?.winRate ?? 48;
    const splitEdge = oppIsBlue ? (blueSplit - 55) * 0.08 : -(redSplit - 55) * 0.08;
    blueScore += splitEdge;
    if (Math.abs(splitEdge) >= 0.4) {
      factors.push({
        label: oppIsBlue ? `${opponentDossier.shortName} Blue WR (${blueSplit}%)` : `${opponentDossier.shortName} Red WR (${redSplit}%)`,
        advantage: splitEdge > 0 ? "blue" : "red",
        impact: Number(Math.abs(splitEdge).toFixed(1)),
      });
    }
  }

  const blueComp = evaluateTeamComp(g.bluePicks, champById);
  const redComp = evaluateTeamComp(g.redPicks, champById);

  const scorePicks = (pickIds) => {
    let val = 0;
    const champs = pickIds.filter(Boolean).map((id) => champById.get(id)).filter(Boolean);
    for (const c of champs) {
      val += c.tier === "S" ? 2.1 : c.tier === "A" ? 1.2 : 0.4;
      if (c.isFlex) val += 0.55;
    }
    return val;
  };

  const tierDiff = scorePicks(g.bluePicks) - scorePicks(g.redPicks);
  blueScore += tierDiff;
  if (Math.abs(tierDiff) >= 0.8) {
    factors.push({
      label: tierDiff > 0 ? "Blue Tier & Flex Edge" : "Red Tier & Flex Edge",
      advantage: tierDiff > 0 ? "blue" : "red",
      impact: Number(Math.abs(tierDiff).toFixed(1)),
    });
  }

  // 2) Comp structure & damage profile balance
  const compBonus = (comp) => {
    if (!comp.count) return 0;
    let b = 0;
    if (comp.count >= 3 && (comp.damage.adPct >= 80 || comp.damage.apPct >= 80)) b -= 2.8;
    if (comp.count >= 2 && comp.traits.engage >= 74) b += 1.2;
    if (comp.count >= 2 && comp.traits.frontline >= 62) b += 1.0;
    if (comp.count >= 2 && comp.traits.waveclear >= 74) b += 0.8;
    return b;
  };
  const compDiff = compBonus(blueComp) - compBonus(redComp);
  blueScore += compDiff;
  if (Math.abs(compDiff) >= 0.9) {
    factors.push({
      label: compDiff > 0 ? "Blue Comp Synergy" : "Red Comp Synergy",
      advantage: compDiff > 0 ? "blue" : "red",
      impact: Number(Math.abs(compDiff).toFixed(1)),
    });
  }

  // 3) Opponent priority threat denial vs comfort capture
  if (opponentDossier?.priorityThreats?.length) {
    const oppIsRed = g.redTeam.toLowerCase() === opponentDossier.teamName.toLowerCase();
    const oppPicks = oppIsRed ? g.redPicks : g.bluePicks;
    const ourBans = oppIsRed ? g.blueBans : g.redBans;
    const ourPicks = oppIsRed ? g.bluePicks : g.redPicks;
    let threatNet = 0; // positive = favors Blue
    for (const t of opponentDossier.priorityThreats.slice(0, 6)) {
      const weight = t.threatScore >= 85 ? 1.8 : 1.1;
      if (oppPicks.includes(t.championId)) threatNet += oppIsRed ? -weight : weight;
      else if (ourBans.includes(t.championId) || ourPicks.includes(t.championId)) threatNet += oppIsRed ? weight * 0.65 : -weight * 0.65;
    }
    blueScore += threatNet;
    if (Math.abs(threatNet) >= 0.7) {
      factors.push({
        label: threatNet > 0 ? "Threat Denial Advantage" : `${opponentDossier.shortName} Comfort Priority`,
        advantage: threatNet > 0 ? "blue" : "red",
        impact: Number(Math.abs(threatNet).toFixed(1)),
      });
    }
  }

  const bluePct = Number(Math.min(72.0, Math.max(28.0, blueScore)).toFixed(1));
  const redPct = Number((100 - bluePct).toFixed(1));
  return {
    bluePct,
    redPct,
    favoredSide: bluePct > 50.4 ? "blue" : redPct > 50.4 ? "red" : "even",
    factors: factors.sort((a, b) => b.impact - a.impact).slice(0, 3),
  };
}

/**
 * Context-Aware Coach Recommendation Engine (Top 5 Picks or Bans for current active step).
 */
export function recommendNextActions({ series, champions, champById, opponentDossier = null }) {
  const g = series.games[series.activeGameIndex];
  if (!g || g.stepIndex >= DRAFT_STEPS.length) {
    return { complete: true, step: null, recommendations: [] };
  }

  const step = DRAFT_STEPS[g.stepIndex];
  const baseProb = computeDraftWinProbability({ series, champById, opponentDossier });
  const baseForActing = step.side === "blue" ? baseProb.bluePct : baseProb.redPct;
  const unavailable = getUnavailableInGame(series, series.activeGameIndex);
  const available = champions.filter((c) => !unavailable.has(c.id));

  const actingPicks = step.side === "blue" ? g.bluePicks : g.redPicks;
  const enemyPicks = step.side === "blue" ? g.redPicks : g.bluePicks;
  const actingTeamName = step.side === "blue" ? g.blueTeam : g.redTeam;
  const actingComp = evaluateTeamComp(actingPicks, champById);
  const enemyComp = evaluateTeamComp(enemyPicks, champById);
  const cliffs = new Map(computeRoleCliffs(series, champions).map((c) => [c.role, c]));

  const oppThreats = new Map();
  if (opponentDossier?.priorityThreats) {
    for (const t of opponentDossier.priorityThreats) {
      oppThreats.set(t.championId, t);
    }
  }

  const scored = available.map((ch) => {
    let score = ch.tier === "S" ? 62 : ch.tier === "A" ? 48 : 30;
    const reasons = [];

    if (step.type === "ban") {
      const threat = oppThreats.get(ch.id);
      if (threat && actingTeamName === series.ourTeam) {
        score += Math.round(threat.threatScore * 0.45);
        reasons.push(`${opponentDossier.shortName} ${threat.winRate}% WR priority (${threat.games}g)`);
      }
      // Phase 2 targeted role pinch against enemy open roles
      const hitsEnemyOpenRole = ch.roles.some((r) => enemyComp.openRoles.includes(r));
      if (g.stepIndex >= 12 && hitsEnemyOpenRole) {
        score += 18;
        const pinchedRole = ch.roles.find((r) => enemyComp.openRoles.includes(r));
        const cliff = cliffs.get(pinchedRole);
        if (cliff && cliff.severity !== "HEALTHY") {
          score += 14;
          reasons.push(`Pinches ${pinchedRole} Fearless cliff (${cliff.remainingSTierCount} S-tier left)`);
        } else {
          reasons.push(`Targets opponent open ${pinchedRole} slot`);
        }
      }
      if (ch.isFlex && g.stepIndex < 6) {
        score += 12;
        reasons.push(`Denies ${ch.roles.join("/")} flex ambiguity`);
      }
      if (!reasons.length) {
        reasons.push(`High ${ch.tier}-tier contested meta priority (${ch.primaryRole})`);
      }
    } else {
      // PICK scoring
      const fillsOpen = ch.roles.some((r) => actingComp.openRoles.includes(r));
      if (fillsOpen) {
        score += 22;
      } else {
        score -= 45;
      }
      if (ch.isFlex && actingComp.count < 3) {
        score += 14;
        reasons.push(`Flexes ${ch.roles.join("/")}`);
      }
      // Damage balance bonus
      if (actingComp.count >= 2) {
        if (actingComp.damage.adPct >= 70 && ch.dmg === "AP") {
          score += 16;
          reasons.push("Balances heavy AD comp with AP threat");
        } else if (actingComp.damage.apPct >= 70 && ch.dmg === "AD") {
          score += 16;
          reasons.push("Balances heavy AP comp with AD threat");
        }
      }
      // Missing engage / frontline / waveclear
      if (actingComp.count >= 2 && actingComp.traits.engage < 65 && ch.traits.engage >= 84) {
        score += 14;
        reasons.push("Adds reliable primary engage");
      }
      if (actingComp.count >= 2 && actingComp.traits.frontline < 55 && ch.traits.frontline >= 80) {
        score += 12;
        reasons.push("Stabilizes objective frontline");
      }
      if (actingComp.count >= 2 && actingComp.traits.waveclear < 65 && ch.traits.waveclear >= 86) {
        score += 10;
        reasons.push("Secures mid-lane wave priority");
      }
      // Fearless scarcity protection
      const openRoleMatch = ch.roles.find((r) => actingComp.openRoles.includes(r));
      const cliff = openRoleMatch ? cliffs.get(openRoleMatch) : null;
      if (cliff && cliff.severity !== "HEALTHY" && ch.tier === "S") {
        score += 11;
        reasons.push(`Secures scarce ${openRoleMatch} S-tier before cliff`);
      }
      // Deny opponent comfort pick
      const threat = oppThreats.get(ch.id);
      if (threat && actingTeamName === series.ourTeam && threat.threatScore >= 75) {
        score += 9;
        reasons.push(`Denies ${opponentDossier.shortName} comfort pick`);
      }
      if (!reasons.length) {
        reasons.push(`Strong ${ch.tier}-tier ${ch.primaryRole} fit (${ch.dmg})`);
      }
    }

    return {
      championId: ch.id,
      name: ch.name,
      iconUrl: ch.iconUrl,
      primaryRole: ch.primaryRole,
      roles: ch.roles,
      tier: ch.tier,
      dmg: ch.dmg,
      score: Math.min(99, Math.max(10, Math.round(score))),
      reasons: reasons.slice(0, 2),
    };
  });

  scored.sort((a, b) => b.score - a.score);
  const top5 = scored.slice(0, 5).map((rec) => {
    let winrateDelta = 0;
    try {
      const sim = applyDraftAction(series, rec.championId);
      const simProb = computeDraftWinProbability({ series: sim, champById, opponentDossier });
      const simForActing = step.side === "blue" ? simProb.bluePct : simProb.redPct;
      winrateDelta = Number((simForActing - baseForActing).toFixed(1));
    } catch {
      winrateDelta = 0;
    }
    return { ...rec, winrateDelta };
  });
  return {
    complete: false,
    step,
    actingTeamName,
    baseWinProbability: baseProb,
    recommendations: top5,
  };
}

/**
 * Preloads a realistic Bo5 Hard Fearless Game 3 scenario (C9 Kia 1 - 1 FlyQuest, 20 champions locked across G1–G2)
 * so coaches and hackathon judges can experience the intermission war room in 1 click.
 */
export function buildSampleBo5Game3Series() {
  const series = createSeries({
    format: "Bo5",
    fearlessMode: "hard",
    ourTeam: "Cloud9 Kia",
    opponentTeam: "FlyQuest",
    ourSideGame1: "blue",
  });

  // Game 1 — Cloud9 Kia (Blue) wins vs FlyQuest (Red)
  series.games[0] = {
    gameNumber: 1,
    blueTeam: "Cloud9 Kia",
    redTeam: "FlyQuest",
    blueBans: ["Kalista", "Skarner", "Aurora", "Rakan", "Alistar"],
    redBans: ["Vi", "Rumble", "Azir", "Gnar", "Nautilus"],
    bluePicks: ["KSante", "Sejuani", "Orianna", "Varus", "Rell"],
    redPicks: ["Ambessa", "XinZhao", "Taliyah", "Kaisa", "Leona"],
    stepIndex: 20,
    winner: "blue",
    notes: "C9 controlled Voidgrubs (5-1) and chained Rell + Orianna shockwave setups at 24m Baron.",
  };

  // Game 2 — FlyQuest (Blue) evens series 1-1 vs Cloud9 Kia (Red)
  series.games.push({
    gameNumber: 2,
    blueTeam: "FlyQuest",
    redTeam: "Cloud9 Kia",
    blueBans: ["Vi", "Azir", "Kalista", "Braum", "Renata"],
    redBans: ["Rumble", "Skarner", "Aurora", "Jhin", "Ezreal"],
    bluePicks: ["Gnar", "Maokai", "Yone", "Ashe", "Nautilus"],
    redPicks: ["Jax", "MonkeyKing", "Ahri", "Xayah", "Rakan"],
    stepIndex: 20,
    winner: "blue",
    notes: "FLY pinched engage supports and snowballed Gnar + Ashe pick angles on side lanes.",
  });

  // Game 3 — Cloud9 Kia back on Blue Side, Ban Phase 1 completed + B1/R1/R2 locked, C9 on the clock for B2!
  series.games.push({
    gameNumber: 3,
    blueTeam: "Cloud9 Kia",
    redTeam: "FlyQuest",
    blueBans: ["Skarner", "Kalista", "Aurora", null, null],
    redBans: ["Rumble", "Azir", "Vi", null, null],
    bluePicks: ["Jayce", null, null, null, null],
    redPicks: ["Viego", "Sylas", null, null, null],
    stepIndex: 9, // Next up: B2 (Cloud9 Kia Pick 2!)
    winner: null,
    notes: "20 champions Fearless-locked! Engage supports & S-tier junglers heavily pinched.",
  });

  series.activeGameIndex = 2;
  return series;
}
