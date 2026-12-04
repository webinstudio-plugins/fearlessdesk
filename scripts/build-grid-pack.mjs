#!/usr/bin/env node
/**
 * FearlessDesk Local Cloud9 GRID Starter Connector (Zero-Redistribution Compliant).
 * Reads local decompressed GRID League of Legends event feeds from STL_DATA_DIR
 * (default: ../stl-hackathon-2026-grid-starter) and outputs a ready-to-import
 * FearlessDesk Scouting Dossier JSON inside data-local/ (gitignored).
 *
 * Usage:
 *   STL_DATA_DIR=../stl-hackathon-2026-grid-starter node scripts/build-grid-pack.mjs --series 2748702 --team "Cloud9 Kia"
 */
import fs from "node:fs";
import path from "node:path";
import { parseGridOrScrimJson } from "../docs/lib/scouting-engine.js";

const args = process.argv.slice(2);
const getArg = (flag, def = "") => {
  const i = args.indexOf(flag);
  return i >= 0 && args[i + 1] ? args[i + 1] : def;
};

const dataDir = path.resolve(process.env.STL_DATA_DIR || "../stl-hackathon-2026-grid-starter");
const seriesArg = getArg("--series", "");
const teamName = getArg("--team", "");
const outFile = path.resolve(getArg("--out", "./data-local/fearlessdesk-grid-dossier.json"));

if (!seriesArg) {
  console.log("FearlessDesk Local GRID LoL Connector (respects Cloud9 GRID non-redistribution license)");
  console.log("Usage: STL_DATA_DIR=../stl-hackathon-2026-grid-starter node scripts/build-grid-pack.mjs --series <id1,id2> [--team \"Cloud9 Kia\"]");
  console.log("Note: Decompress target lol/events_<id>_grid.jsonl.zst locally with `zstd -d` first.");
  process.exit(0);
}

const ids = seriesArg.split(",").map((s) => s.trim()).filter(Boolean);
const combinedGames = [];

for (const id of ids) {
  const feedPath = path.join(dataDir, "lol", `events_${id}_grid.jsonl`);
  if (!fs.existsSync(feedPath)) {
    console.error(`GRID feed file not found: ${feedPath}`);
    console.error(`Decompress first: zstd -d "${feedPath}.zst"`);
    process.exit(1);
  }
  const raw = fs.readFileSync(feedPath, "utf8");
  const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  let lastFull = null;
  for (const line of lines) {
    try {
      const env = JSON.parse(line);
      if (env?.seriesState?.games) lastFull = env.seriesState;
      for (const ev of env?.events || []) {
        if (ev?.includesFullState && ev?.seriesState?.games) lastFull = ev.seriesState;
      }
    } catch {
      // skip non-JSON line
    }
  }
  if (lastFull?.games?.length) {
    combinedGames.push(...lastFull.games);
  }
}

if (!combinedGames.length) {
  console.error("No valid includesFullState seriesState.games found in specified GRID feeds.");
  process.exit(1);
}

const dossier = parseGridOrScrimJson({ seriesState: { games: combinedGames } }, teamName);
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify({ seriesState: { games: combinedGames }, parsedDossier: dossier }, null, 2), "utf8");
console.log(`Built FearlessDesk GRID dossier for ${dossier.teamName} (${dossier.sampleSize} games, ${dossier.record.winRate}% WR) -> ${outFile}`);
