# FearlessDesk — League of Legends Fearless Draft Organizer & Macro Scouting War Room

[![License: MIT](https://img.shields.io/badge/License-MIT-0095FF.svg)](./LICENSE)
[![Live Demo](https://img.shields.io/badge/Live_Demo-GitHub_Pages-0B101B.svg)](https://webinstudio-plugins.github.io/fearlessdesk/)
[![Data Source](https://img.shields.io/badge/Riot_Data_Dragon-16.23.1_(173_Champs)-146E51.svg)](https://ddragon.leagueoflegends.com/)
[![GRID Compatible](https://img.shields.io/badge/GRID_Esports-Series_State_JSON-1554F6.svg)](#3-macro-scouting-grid-series-state-ingestion--how-to-win-counter-strategies)

> **Built for Cloud9 × JetBrains: Sky's The Limit Hackathon 2026 — Category 2 (League of Legends: Macro Scouting & Draft Management System)**

**Live Interactive Demo:** https://webinstudio-plugins.github.io/fearlessdesk/  
**AI Workflow Case Study (Bonus Prize):** [docs/AI_WORKFLOW_CASE_STUDY.md](./docs/AI_WORKFLOW_CASE_STUDY.md)

---

## Why FearlessDesk? (Eliminating Fearless Draft Spreadsheet Chaos)

Under competitive **Bo3/Bo5 Hard Fearless Draft** rules, every champion picked in earlier games is permanently removed for both teams for the rest of the series. By Game 3, **20 meta champions** are locked; by Game 5, **40 champions** are off the board.

During a **5-minute on-stage intermission**, coaches cannot afford to manually cross-reference multi-tab spreadsheets, VOD notes, and champion pools to answer four urgent questions:
1. **Which roles are hitting a Fearless Role Cliff** (e.g., only 1–2 S-tier engage supports or frontline junglers left)?
2. **Which opponent comfort picks are already burned** vs. still open for a Phase 1/Phase 2 pinch?
3. **How does each candidate pick or ban shift our live win probability** and damage/engage balance right now?
4. **What concrete, data-backed "How to Win" counter-strategies** should we print or pull up before walking back on stage?

**FearlessDesk** combines both Category 2 blueprints—a **Modular Fearless Draft Organizer** and an **Automated Macro Scouting Tool**—into a zero-dependency, broadcast-grade coaching war room backed by live **Riot Data Dragon (`16.23.1`, 173 champions)** and **official GRID Esports Series State JSON ingestion**.

---

## Product Tour

### 1. Broadcast Draft War Room & Live Winrate Impact
Opens directly into a realistic **Bo5 Hard Fearless Game 3 scenario (`Cloud9 Kia 1 – 1 FlyQuest`, 20 champions burned, C9 on the clock for `B2`)** so coaches and judges can test the full intermission workflow immediately.
- **Official 20-step tournament pick/ban sequence** (`BB1..BB5`, `RB1..RB5`, `B1..B5`, `R1..R5`) with instant Undo (`Ctrl+Z`), Side Swap, and `Bo1 / Bo3 / Bo5` + `Hard / Soft / Standard Fearless` switching.
- **Live Draft Winrate Impact Ribbon**: Real-time Blue vs Red win probability calibrated from pro side priors, linked opponent side splits, tier/flex leverage, comp balance, and opponent threat denial.
- **173-Champion Live Riot Data Dragon Pool**: Instant `/` search, `TOP / JGL / MID / BOT / SUP` role filtering, `Hide Locked` toggle, and `G1 / G2 / BAN / PICK` lockout overlays.

![FearlessDesk Draft War Room](./assets/01_draft_war_room.png)

### 2. Fearless Lockout Vault, Role Cliff Detector & Coach Copilot
- **Role Cliff Health Strip**: Tracks S/A-tier pool depletion across all 5 roles (`HEALTHY` / `PINCHED` / `CRITICAL`) and surfaces the top remaining meta options per role.
- **Burned Pool Ledger by Game**: Visual portrait ledger grouped by `G1`, `G2`, `G3`, `G4` with Blue/Red side indicators.
- **Context-Aware Coach Copilot**: Ranks the Top 5 picks or bans for the exact active draft slot with deterministic reasoning tags AND a **simulated `+X.X% WR` Winrate Delta** for every suggestion—with **1-click `Lock In`**.
- **3-Phase Power Curve SVG & 6-Trait Head-to-Head Telemetry**: Live Early (`0–15m`), Mid (`15–28m`), and Late (`28m+`) power comparison plus Engage, Frontline, Waveclear, Pick, Peel, and Scaling bars with automatic Heavy-AD / Heavy-AP / Low-Frontline warnings.

![Fearless Lockout Vault and Coach Copilot](./assets/02_fearless_vault_cliffs.png)

### 3. Macro Scouting, GRID Series State Ingestion & "How to Win" Counter-Strategies
- **4 Pre-Structured Pro Dossiers**: `FlyQuest`, `Team Liquid`, **`Cloud9 Kia (Self-Scout)`**, and `T1 (International Benchmark)`.
- **Real GRID Series State JSON / Scrim Importer**: Drag/upload or paste official GRID `seriesState.games[]` JSON (or click **`Load Sample GRID Series (Shopify Rebellion vs C9)`**) to dynamically compute win rates, Blue/Red side splits, `GD@15`, `Voidgrubs/g`, `1st Tower %`, `Baron %`, Must-Ban Threat Scores, and 5-Role Roster Pools.
- **Data-Backed "How to Win" Counter-Strategies**: Automatically generates 3 quantified C9 counter-strategies cross-referencing opponent macro splits and active Game 1–5 Fearless lockouts.
- **Live Comfort Pool Erosion**: Opponent Must-Ban Threats and 5-Role Roster Pools automatically strike out champions burned in earlier games of the active series.

![Macro Scouting and GRID Ingestion](./assets/03_macro_scouting_grid.png)

### 4. On-Stage Intermission Prep Sheet & Series Export
- **1-Page Printable A4 / Letter Match Brief** (`@media print` tuned for clean single-page output) compiling Must-Ban Targets, "How to Win" Counter-Strategies, Role Cliff Priority Matrix, Fearless Burned Pool Ledger, Game Draft Diagnostics, and persistent Coach Intermission Notes.
- **1-Click Copy Markdown Brief**, **Export Series JSON**, and **Import Series JSON** for sharing scrim/stage drafts across coaching staff.

![On-Stage Intermission Prep Sheet](./assets/04_prep_sheet.png)

---

## Methodology & Technical Architecture

FearlessDesk is built as a **pure, zero-dependency ES Module web application** (`docs/`) with an optional local Node static server (`server.js`) and deterministic automated tests (`node:test`).

```text
fearlessdesk/
├── LICENSE                         # MIT License
├── package.json                    # Zero-dep ESM package (`npm start`, `npm test`)
├── server.js                       # Local static server (http://127.0.0.1:3109)
├── test/
│   └── draft-engine.test.mjs       # 9 automated unit test suites (node:test)
├── assets/                         # High-DPI Playwright QA screenshots
└── docs/                           # GitHub Pages production root
    ├── index.html                  # Semantic 3-workspace broadcast shell
    ├── styles.css                  # Cloud9 broadcast-editorial design system + @media print
    ├── app.js                      # Reactive UI state, persistence, keyboard shortcuts
    ├── AI_WORKFLOW_CASE_STUDY.md   # Bonus Prize workflow write-up
    └── lib/
        ├── pro-meta.js             # Live Riot Data Dragon loader + 84 curated pro meta profiles
        ├── draft-engine.js         # 20-step FSM, Fearless Vault, Role Cliffs, Win Prob & Copilot
        └── scouting-engine.js      # Benchmark dossiers, GRID JSON parser & How-to-Win generator
```

### Core Algorithmic Components
1. **Modular Fearless Rule Engine (`getFearlessLockouts`)**:
   - **Hard Fearless**: Locks every champion picked by *either* team in games `1..(N-1)` from both picking and banning in Game `N`.
   - **Soft Fearless**: Dynamically evaluates lockouts relative to the currently acting team's own prior picks.
   - **Standard**: Classic single-game uniqueness only.
2. **Role Cliff Depletion Detector (`computeRoleCliffs`)**:
   - Tracks remaining S-tier and A-tier pro-meta options per role (`TOP`, `JGL`, `MID`, `BOT`, `SUP`) against all Fearless-burned and current-game unavailable picks, flagging `CRITICAL` (`<= 2` S-tier left or `>= 48%` depletion) and `PINCHED` (`<= 4` S-tier or `>= 28%`) thresholds.
3. **Live Draft Win Probability & Delta Simulator (`computeDraftWinProbability`, `recommendNextActions`)**:
   - Combines pro side prior calibrated by linked opponent Blue/Red `sideSplits`, tier/flex draft value, team composition structure (damage split penalties, engage/frontline/waveclear synergy), and opponent comfort-threat denial.
   - For each Top-5 Copilot suggestion, runs an immutable `applyDraftAction()` lookahead to compute the exact projected **`winrateDelta` (`+X.X% WR`)** before the coach commits.
4. **GRID Series State JSON Ingestion (`parseGridOrScrimJson`)**:
   - Accepts official GRID Esports `seriesState.games[].teams[]` payloads or simplified coach scrim JSON arrays, normalizes Riot internal champion keys (`Wukong → MonkeyKing`, `LeBlanc → Leblanc`, `K'Sante → KSante`, etc.), and builds a full scouting dossier plus 3 Fearless-aware **"How to Win"** counter-strategies (`generateHowToWinInsights`).

---

## Quick Start (15 Seconds Locally)

Requires **Node.js 20+** (zero `npm install` needed):

```bash
git clone https://github.com/webinstudio-plugins/fearlessdesk.git
cd fearlessdesk

# Run all 9 deterministic engine & official GRID LoL schema unit tests
npm test

# Start local war room server at http://127.0.0.1:3109
npm start

# Optional: Stream official Cloud9 GRID LoL .jsonl.zst feeds directly via STL_DATA_DIR (zero decompression, zero redistribution)
STL_DATA_DIR=../stl-hackathon-2026-grid-starter npm run import:grid -- --team "Cloud9 Kia" --limit 5
```

### Running in JetBrains WebStorm 2026.3
1. Open the cloned `fearlessdesk/` folder directly in **JetBrains WebStorm 2026.3** (`.idea/` project settings, Node.js Server/Test run configurations, and static inspection profile are committed to the repository).
2. Run `test/draft-engine.test.mjs` (`9/9 passing`) from the built-in Node.js test runner to inspect every Fearless draft rule, win-probability calculation, and official GRID `draftActions[]` / `objectives[]` / `GD@15` parser branch.
3. Run `server.js` from the IDE Run tool window or preview `docs/index.html` directly, and run WebStorm static inspections against `.idea/inspectionProfiles/Project_Default.xml`.

---

## License

MIT License — see [LICENSE](./LICENSE). League of Legends champion names and Data Dragon assets are property of Riot Games, Inc. and loaded dynamically via Riot's public Data Dragon CDN.
