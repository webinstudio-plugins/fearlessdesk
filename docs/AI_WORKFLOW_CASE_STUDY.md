# AI-Powered Workflow Case Study: Building FearlessDesk

**Target Award:** Cloud9 × JetBrains: Sky's The Limit Hackathon 2026 — **Bonus Prize: Best AI-Powered Workflow Story**  
**Primary Entry:** [FearlessDesk](https://webinstudio-plugins.github.io/fearlessdesk/) — Category 2 (League of Legends: Macro Scouting & Draft Management System)  
**Repository:** https://github.com/webinstudio-plugins/fearlessdesk

---

## 1. The Engineering Challenge

Pro League of Legends coaching tools typically fail in one of two ways during a hackathon sprint:
- **Spreadsheet-style prototypes** with working math but unreadable, cluttered UIs that no coach could use during a 5-minute on-stage intermission.
- **Static visual mockups** that look flashy in a screenshot but break the moment you try real tournament rules (20-step pick/ban order, Hard vs. Soft Fearless lockouts, live Riot Data Dragon champion IDs, or real GRID Series State JSON ingestion).

Our goal was to ship **both**—a deterministic, unit-tested Fearless Draft + Macro Scouting engine **and** a broadcast-grade coaching interface—with **zero external runtime dependencies** so the entire platform deploys cleanly to GitHub Pages and runs offline at tournament venues.

---

## 2. How AI Agents & Structured Tooling Accelerated the Build

Rather than prompting an AI model for a single monolithic file ("vibe-coding" a brittle prototype), we structured our workflow around **four disciplined engineering stages** that pair naturally with **JetBrains IDEs (WebStorm / IntelliJ IDEA)** and **JetBrains Air** multi-agent workflows (`Codex` + `Claude` / `Junie`):

### Stage 1: Contract-First Deterministic Engine + Automated Test Suite
Before writing a single line of HTML or CSS, we authored three pure ES modules (`docs/lib/pro-meta.js`, `docs/lib/draft-engine.js`, `docs/lib/scouting-engine.js`) with explicit function contracts and verified them with `node:test` (`test/draft-engine.test.mjs`):
- 20-step tournament draft FSM (`applyDraftAction`, `undoDraftAction`, `advanceToNextGame`)
- Hard / Soft / Standard Fearless lockout resolution (`getFearlessLockouts`)
- Role Cliff Depletion Detector (`computeRoleCliffs`)
- Real-Time Draft Win Probability & Lookahead Simulator (`computeDraftWinProbability`, `recommendNextActions`)
- Official GRID Series State JSON parser & "How to Win" counter-strategy synthesizer (`parseGridOrScrimJson`, `generateHowToWinInsights`)

**Why this mattered for AI velocity:** Locking down exact module exports and passing unit tests first gave our UI coding agent a rock-solid API contract—eliminating hallucinated property names and state desynchronization bugs.

### Stage 2: Live External Data Verification Caught Subtle Riot API Edge Cases Early
Before generating the UI, we wrote a one-line verification script cross-checking all 84 curated pro-meta champion keys against Riot's live Data Dragon `16.23.1` endpoint (`173` champions). That automated check immediately caught two classic Riot Data Dragon quirks:
- **`Wukong`** is indexed internally by Riot Data Dragon as **`MonkeyKing`** (`MonkeyKing.png`).
- **`LeBlanc`** is indexed internally as **`Leblanc`** (`Leblanc.png`).

Fixing both keys across `pro-meta.js`, `draft-engine.js`, and `scouting-engine.js` (`normalizeChampKey`) before UI integration guaranteed **0 broken champion portraits** across all 173 champions, benchmark dossiers, and imported GRID match files.

### Stage 3: Design-Constrained Broadcast Frontend with Codex (`gpt-6.2-astra`)
Instead of accepting generic dark-neon AI boilerplate, we fed `Codex (gpt-6.2-astra)` a strict **Zero AI-Slop Design Brief** alongside curated visual references:
- Cloud9-aligned palette: light `#F3F5F8` editorial workspace + obsidian `#0B101B` broadcast Draft Stage + Cloud9 Sky Cobalt `#0095FF` and Crimson `#E11D48` side encoding.
- Tabular monospace telemetry (`JetBrains Mono`), custom SVG role/UI glyphs (zero emoji clutter), and a single-page `@media print` A4/Letter on-stage prep brief.
- Codex generated `docs/index.html`, `docs/styles.css`, and `docs/app.js` against our tested ES module contracts, then ran automated headless checks across `1440×900`, `1280×720`, and `390×844` viewports, verifying zero horizontal overflow and single-page print layout.

### Stage 4: Iterative Feature Layering & JetBrains WebStorm 2026.3 Static Inspection
After reviewing Cloud9's official Category 2 `Submission Specifics`, we layered two high-impact coaching capabilities directly onto the verified engine and UI without breaking any existing tests:
1. **Live Draft Winrate Impact (`computeDraftWinProbability` + `winrateDelta`)**: Real-time Blue vs. Red win probability ribbon directly below the broadcast ban strip, plus exact projected `+X.X% WR` impact badges on every Coach Copilot recommendation.
2. **Data-Backed "How to Win" Counter-Strategies (`generateHowToWinInsights`)**: Three dynamically computed, quantified counter-strategy cards cross-referencing opponent side splits, Voidgrubs/GD@15 tempo, and Game 1–5 Fearless pool erosion.

We then ran **JetBrains WebStorm 2026.3.0.1 (`Build #WS-263.7307.348`)** headless static code inspection (`inspect.bat` using our committed `.idea/inspectionProfiles/Project_Default.xml`) across the entire codebase, which surfaced three concrete cleanup items that unit tests alone did not flag:
- `ES6UnusedImports` in `test/draft-engine.test.mjs` (`advanceToNextGame` imported without assertion — fixed by adding a live side-swap progression test).
- `JSUnusedAssignment` in `docs/lib/draft-engine.js` (redundant initializer on `winrateDelta`).
- `MarkdownUnresolvedHeaderReference` in `README.md` (broken `#grid-series-state-json-ingestion` anchor badge).

All **8 unit tests** (`npm test`), **JetBrains WebStorm 2026.3 re-inspection**, and live Playwright QA across 5 views passed with **0 console errors** and **0 horizontal overflow**.

---

## 3. Key Takeaways for Builders Using JetBrains IDEs + AI Coding Agents

| Practice | Impact on FearlessDesk |
| :--- | :--- |
| **Test-backed engine contracts before UI generation** | Reduced UI integration errors to zero; 7/7 deterministic `node:test` specs remained green through every refactor. |
| **Live schema cross-checks (`DDragon 16.23.1`)** | Caught `MonkeyKing` & `Leblanc` key mismatches before a single screenshot or user test ran. |
| **Visual references + Anti-AI-Slop constraints** | Transformed agent UI output from generic SaaS templates into a cohesive Cloud9 broadcast war room. |
| **Browser-level automated QA (`1440px`, `1280px`, `390px`, `@media print`)** | Verified real Riot portrait rendering, keyboard shortcuts, GRID JSON ingestion, and 1-page print output automatically. |

---

## 4. Reproducing & Extending in JetBrains WebStorm / JetBrains Air

```bash
git clone https://github.com/webinstudio-plugins/fearlessdesk.git
cd fearlessdesk
npm test   # 7/7 passing in <100ms
npm start  # Live local war room at http://127.0.0.1:3109
```

Open `fearlessdesk/` in **JetBrains WebStorm** (or **IntelliJ IDEA** with **JetBrains Air**) to run/debug `test/draft-engine.test.mjs`, inspect diffs side-by-side alongside coding agents, and extend custom team scouting packs or GRID telemetry parsers.
