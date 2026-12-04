#!/usr/bin/env node
/**
 * FearlessDesk Local Cloud9 GRID Starter Connector (Zero-Redistribution Compliant).
 * Streams official zstd-compressed (.jsonl.zst) or plain (.jsonl) GRID League of Legends
 * event feeds directly from STL_DATA_DIR (default: ../stl-hackathon-2026-grid-starter)
 * using Node's native zlib Zstandard decoder (zero npm dependencies, zero disk decompression)
 * and outputs a ready-to-import FearlessDesk Scouting Dossier JSON into data-local/ (gitignored).
 *
 * Usage:
 *   STL_DATA_DIR=../stl-hackathon-2026-grid-starter npm run import:grid -- --team "Cloud9 Kia" --limit 5
 *   STL_DATA_DIR=../stl-hackathon-2026-grid-starter npm run import:grid -- --series 2754505,2754509 --team "Cloud9 Kia"
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import readline from "node:readline";
import { parseGridOrScrimJson } from "../docs/lib/scouting-engine.js";

const args = process.argv.slice(2);
const getArg = (flag, def = "") => {
  const i = args.indexOf(flag);
  return i >= 0 && args[i + 1] ? args[i + 1] : def;
};

const dataDir = path.resolve(process.env.STL_DATA_DIR || "../stl-hackathon-2026-grid-starter");
const seriesArg = getArg("--series", "");
const teamName = getArg("--team", "");
const limit = Math.max(1, Number(getArg("--limit", "10")) || 10);
const outFile = path.resolve(getArg("--out", "./data-local/fearlessdesk-grid-dossier.json"));

function discoverSeriesFromCsv(csvPath, teamFilter, maxCount) {
  if (!fs.existsSync(csvPath)) return [];
  const lines = fs.readFileSync(csvPath, "utf8").split(/\r?\n/).filter(Boolean);
  const matched = [];
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (teamFilter && !line.toLowerCase().includes(teamFilter.toLowerCase())) continue;
    const id = line.split(",")[0]?.trim();
    if (id && /^\d+$/.test(id)) matched.push(id);
    if (matched.length >= maxCount) break;
  }
  return matched;
}

async function streamSeriesFeed(feedPath) {
  const isZst = feedPath.endsWith(".zst");
  const rawStream = fs.createReadStream(feedPath);
  const inputStream = isZst
    ? rawStream.pipe(zlib.createZstdDecompress())
    : rawStream;

  let lastValidFull = null;
  let lastFallbackFull = null;
  const gd15ByGameTeam = new Map();

  const rl = readline.createInterface({ input: inputStream, crlfDelay: Infinity });
  for await (const line of rl) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    let env;
    try {
      env = JSON.parse(trimmed);
    } catch {
      continue;
    }
    for (const ev of env?.events || []) {
      const state = ev?.seriesState;
      if (!state?.games) continue;
      for (const g of state.games) {
        const sec = Number(g?.clock?.currentSeconds || 0);
        if (sec >= 900 && !gd15ByGameTeam.has(String(g.id)) && Array.isArray(g.teams) && g.teams.length >= 2) {
          const [a, b] = g.teams;
          const aGold = Number(a.totalMoneyEarned ?? a.netWorth ?? 0);
          const bGold = Number(b.totalMoneyEarned ?? b.netWorth ?? 0);
          if (aGold > 0 && bGold > 0) {
            gd15ByGameTeam.set(String(g.id), {
              [String(a.id || a.name)]: aGold - bGold,
              [String(b.id || b.name)]: bGold - aGold,
            });
          }
        }
      }
      if (ev?.includesFullState) {
        if (state.valid !== false) lastValidFull = state;
        else lastFallbackFull = state;
      }
    }
  }

  const chosen = lastValidFull || lastFallbackFull;
  if (!chosen?.games?.length) return [];
  return chosen.games.map((g) => {
    const snap = gd15ByGameTeam.get(String(g.id));
    if (!snap) return g;
    return {
      ...g,
      teams: (g.teams || []).map((t) => ({
        ...t,
        gd15: t.gd15 ?? snap[String(t.id || t.name)] ?? t.moneyDifference ?? 0,
      })),
    };
  });
}

if (!seriesArg && !teamName) {
  console.log("FearlessDesk Local GRID LoL Connector (streams .jsonl.zst directly; zero data redistribution)");
  console.log("Usage:");
  console.log("  STL_DATA_DIR=../stl-hackathon-2026-grid-starter npm run import:grid -- --team \"Cloud9 Kia\" --limit 5");
  console.log("  STL_DATA_DIR=../stl-hackathon-2026-grid-starter npm run import:grid -- --series 2754505 --team \"Cloud9 Kia\"");
  process.exit(0);
}

const ids = seriesArg
  ? seriesArg.split(",").map((s) => s.trim()).filter(Boolean)
  : discoverSeriesFromCsv(path.join(dataDir, "lol", "series.csv"), teamName, limit);

if (!ids.length) {
  console.error(`No matching LoL series found in ${path.join(dataDir, "lol", "series.csv")} for team "${teamName}".`);
  process.exit(1);
}

const combinedGames = [];
let loadedSeries = 0;

for (const id of ids) {
  const zstPath = path.join(dataDir, "lol", `events_${id}_grid.jsonl.zst`);
  const plainPath = path.join(dataDir, "lol", `events_${id}_grid.jsonl`);
  const targetPath = fs.existsSync(zstPath) ? zstPath : fs.existsSync(plainPath) ? plainPath : "";
  if (!targetPath) {
    if (seriesArg) {
      console.error(`GRID feed file not found: ${zstPath} (or ${plainPath})`);
      process.exit(1);
    }
    continue;
  }
  const games = await streamSeriesFeed(targetPath);
  if (games.length) {
    combinedGames.push(...games);
    loadedSeries += 1;
  }
}

if (!combinedGames.length) {
  console.error("No valid includesFullState seriesState.games found in specified GRID feeds.");
  process.exit(1);
}

const dossier = parseGridOrScrimJson({ seriesState: { games: combinedGames } }, teamName);
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(
  outFile,
  JSON.stringify({ seriesState: { games: combinedGames }, parsedDossier: dossier }, null, 2),
  "utf8"
);
console.log(
  `Built FearlessDesk GRID dossier for ${dossier.teamName} (${loadedSeries} series, ${dossier.sampleSize} games, ${dossier.record.winRate}% WR, GD@15 ${dossier.macroMetrics.gd15 >= 0 ? "+" : ""}${dossier.macroMetrics.gd15}, ${dossier.macroMetrics.voidgrubsAvg} grubs/g) -> ${outFile}`
);
