import { ROLES, ROLE_LABELS, buildFallbackChampions, loadLiveChampions } from "./lib/pro-meta.js";
import {
  DRAFT_STEPS, createSeries, buildSampleBo5Game3Series, getFearlessLockouts, getUnavailableInGame,
  applyDraftAction, undoDraftAction, advanceToNextGame, getSeriesScore, evaluateTeamComp,
  computeRoleCliffs, computeDraftWinProbability, recommendNextActions,
} from "./lib/draft-engine.js";
import {
  BENCHMARK_DOSSIERS, parseGridOrScrimJson, generateHowToWinInsights, SAMPLE_GRID_SERIES_JSON,
} from "./lib/scouting-engine.js";

const $ = selector => document.querySelector(selector);
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[c]);
const icons = {
  draft: "M3 4h7v7H3z M14 4h7v7h-7z M3 15h7v5H3z M14 15h7v5h-7z",
  chart: "M3 20V4 M3 20h18 M7 15l5-6 4 3 5-7",
  sheet: "M6 3h9l4 4v14H6z M14 3v5h5 M9 12h7 M9 16h7",
  reset: "M4 5v5h5 M4 10a8 8 0 1 1 0 5",
  undo: "m8 4-5 5 5 5 M3 9h10a6 6 0 0 1 0 12",
  plus: "M12 5v14 M5 12h14", swap: "M3 7h17l-4-4 M21 17H4l4 4",
  flag: "M5 21V3 M5 4h14l-3 4 3 4H5", search: "M16 16l5 5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
  lock: "M5 10h14v11H5z M8 10V7a4 4 0 1 1 8 0v3 M12 14v3",
  arrow: "M5 12h14 M13 6l6 6-6 6", external: "M6 18 18 6 M6 6h12v12",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 7v5l3 2",
  cross: "m6 6 12 12 M18 6 6 18", upload: "M12 16V3 M7 8l5-5 5 5 M4 16v5h16v-5",
  download: "M12 3v13 M7 11l5 5 5-5 M4 17v4h16v-4", print: "M7 8V3h10v5 M7 17H3V9h18v8h-4 M7 14h10v7H7z",
  copy: "M8 8h12v13H8z M16 8V3H3v13h5", check: "m4 13 5 5L20 6",
  target: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
  layers: "m2 7 10-5 10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5",
  shield: "m12 2 8 3v6c0 5-4 8-8 11-4-3-8-6-8-11V5z",
};
function icon(name) {
  return '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="' + icons[name] + '"/></svg>';
}
document.querySelectorAll("[data-icon]").forEach(el => el.outerHTML = icon(el.dataset.icon));
const modes = ["hard", "soft", "standard"];
const sides = ["blue", "red"];
const formats = ["Bo1", "Bo3", "Bo5"];
const cap = str => str[0].toUpperCase() + str.slice(1);
const storageKey = "fearlessdesk_state_v1";
const zone = $("#workspace");
const dialog = $("#dialog");
const textValue = val => typeof val === "string" && Boolean(val.trim());
const fieldsFor = step => step.side + (step.type === "pick" ? "Picks" : "Bans");
function validateSeries(s) {
  const fail = () => { throw new Error("Invalid series file. Check team names, game results, and draft slots."); };
  if (!s || !formats.includes(s.format) || s.maxGames !== Number(s.format[2]) || !modes.includes(s.fearlessMode)
    || !textValue(s.ourTeam) || !textValue(s.opponentTeam) || s.ourTeam === s.opponentTeam
    || !Array.isArray(s.games) || !s.games.length || s.games.length > s.maxGames
    || s.activeGameIndex !== s.games.length - 1) fail();
  const wins = new Map([[s.ourTeam, 0], [s.opponentTeam, 0]]);
  for (const [i, g] of s.games.entries()) {
    if (!g || g.gameNumber !== i + 1 || !wins.has(g.blueTeam) || !wins.has(g.redTeam) || g.blueTeam === g.redTeam
      || !Number.isInteger(g.stepIndex) || g.stepIndex < 0 || g.stepIndex > 20 || typeof g.notes !== "string"
      || !(g.winner === null || (sides.includes(g.winner) && g.stepIndex === 20))
      || (i < s.activeGameIndex && !g.winner) || Math.max(...wins.values()) > s.maxGames / 2) fail();
    const used = new Set();
    for (const step of DRAFT_STEPS) {
      const slots = g[fieldsFor(step)];
      if (!Array.isArray(slots) || slots.length !== 5) fail();
      const id = slots[step.slot];
      if (step.index < g.stepIndex) {
        if (!textValue(id) || !/^[a-zA-Z0-9]+$/.test(id) || used.has(id)) fail();
        used.add(id);
      } else if (id !== null) fail();
    }
    if (g.winner) {
      const team = g[g.winner + "Team"];
      wins.set(team, wins.get(team) + 1);
    }
  }
  return s;
}
function validateDossier(d) {
  const numeric = (o, keys) => keys.every(k => Number.isFinite(o?.[k]));
  return d && textValue(d.id) && textValue(d.teamName) && textValue(d.shortName) && textValue(d.league)
    && Number.isInteger(d.sampleSize) && d.sampleSize > 0 && numeric(d.record, ["wins", "losses", "winRate"])
    && sides.every(side => numeric(d.sideSplits?.[side], ["games", "wins", "winRate"]))
    && numeric(d.macroMetrics, ["gd15", "firstTowerPct", "voidgrubsAvg", "baronControlPct"])
    && Array.isArray(d.priorityThreats) && d.priorityThreats.every(t => t && textValue(t.championId)
      && textValue(t.player) && ROLES.includes(t.role) && numeric(t, ["games", "winRate", "banRate", "threatScore"]))
    && Array.isArray(d.rosterPools) && d.rosterPools.every(p => p && ROLES.includes(p.role) && textValue(p.player)
      && Array.isArray(p.topChamps) && p.topChamps.every(textValue))
    && Array.isArray(d.tendencies) && d.tendencies.every(textValue);
}
function demo() {
  return { series: buildSampleBo5Game3Series(), imports: [], opponent: "flyquest-lta" };
}
function readBundle(raw) {
  const series = validateSeries(raw.series ?? raw);
  const imports = raw.imports ?? [];
  if (!Array.isArray(imports) || !imports.every(validateDossier)) throw new Error("Invalid scouting dossier in series file.");
  const known = [...BENCHMARK_DOSSIERS, ...imports];
  const linked = raw.opponent ?? known.find(d => d.teamName === series.opponentTeam)?.id ?? null;
  if (linked && !known.some(d => d.id === linked)) throw new Error("Unknown linked opponent.");
  return { series, imports, opponent: linked };
}
function restore() {
  try {
    const raw = localStorage.getItem(storageKey);
    return raw ? readBundle(JSON.parse(raw)) : demo();
  } catch { return demo(); }
}
let state = restore();
let view = "draft", inspection = state.series.activeGameIndex, selected = state.opponent || BENCHMARK_DOSSIERS[0].id;
let role = "ALL", search = "", hideLocked = false, gridMessage = "", gridError = false;
let meta = { live: false, patch: "16.23.1", champions: buildFallbackChampions() };
let champions = [], champById = new Map();
let toastTimer;
function notify(message) {
  clearTimeout(toastTimer);
  $("#toast").textContent = message;
  $("#toast").classList.add("show");
  toastTimer = setTimeout(() => $("#toast").classList.remove("show"), 3200);
}
function save() {
  try { localStorage.setItem(storageKey, JSON.stringify(state)); }
  catch { notify("Browser storage is unavailable. Export series JSON to keep your work."); }
}
const dossiers = () => [...BENCHMARK_DOSSIERS, ...state.imports];
const activeOpponent = () => dossiers().find(d => d.id === state.opponent);
const activeGame = () => state.series.games[state.series.activeGameIndex];
function nameOf(id) { return champById.get(id)?.name ?? id; }
function shortTeam(name) {
  if (name === "Cloud9 Kia") return "C9";
  return dossiers().find(d => d.teamName === name)?.shortName || name.slice(0, 3).toUpperCase();
}
const fallbackCache = new Map();
const broken = new Set();
function fallback(id) {
  if (!fallbackCache.has(id)) {
    const palette = [["#2a4850","#90cbc4"],["#453339","#d9a78c"],["#494133","#d5bf81"],["#2d3e59","#a7bbd9"],["#364339","#b0c799"]];
    const seed = [...id].reduce((n,c) => (n * 31 + c.charCodeAt(0)) >>> 0, 0);
    const [bg, fg] = palette[seed % palette.length];
    const initials = nameOf(id).replace(/[^A-Za-z0-9]/g, "").slice(0, 2).toUpperCase();
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="'+bg+'"/><g fill="none" stroke="'+fg+'"><path opacity=".17" stroke-width="8" d="m-15 57 45-60m17 86 43-58"/><path opacity=".52" d="m40 7 23 14v29L40 72 17 50V21z"/><path opacity=".25" d="M23 25 40 15l17 10v22L40 63 23 47z"/></g><text x="40" y="47" text-anchor="middle" font-family="Arial,sans-serif" font-size="25" font-weight="700" fill="'+fg+'">'+esc(initials)+'</text></svg>';
    fallbackCache.set(id, "data:image/svg+xml," + encodeURIComponent(svg));
  }
  return fallbackCache.get(id);
}
function portrait(id, cls = "") {
  const name = nameOf(id);
  const url = champById.get(id)?.iconUrl || ('https://ddragon.leagueoflegends.com/cdn/'+encodeURIComponent(meta.patch)+'/img/champion/'+encodeURIComponent(id)+'.png');
  return '<img class="portrait '+cls+'" data-champ="'+esc(id)+'" alt="'+esc(name)+'" style="background-image:url(&quot;'+esc(fallback(id))+'&quot;)" src="'+esc(broken.has(url) ? fallback(id) : url)+'" decoding="async">';
}
document.addEventListener("error", e => {
  const img = e.target;
  if (img instanceof HTMLImageElement && img.dataset.champ && !img.src.startsWith("data:")) {
    broken.add(img.src);
    img.src = fallback(img.dataset.champ);
  }
}, true);
function installRoster(result) {
  meta = result;
  champions = [...result.champions].sort((a,b) => a.name.localeCompare(b.name));
  champById = new Map(champions.map(c => [c.id, c]));
  $("#source").innerHTML = '<b class="dot '+(meta.live ? "green" : "amber")+'"></b>'+esc(meta.live ? "DDragon "+meta.patch : "Offline Meta")+' · '+champions.length+' Champs';
}
function context(index) {
  const series = { ...state.series, activeGameIndex: index };
  const game = series.games[index];
  return {
    series, game, index, step: DRAFT_STEPS[game.stepIndex],
    editable: index === state.series.activeGameIndex && !game.winner,
    locks: getFearlessLockouts(series, index), unavailable: getUnavailableInGame(series, index),
    cliffs: computeRoleCliffs(series, meta.champions),
    blue: evaluateTeamComp(game.bluePicks, champById), red: evaluateTeamComp(game.redPicks, champById),
    winProb: computeDraftWinProbability({ series, champById, opponentDossier: activeOpponent() }),
  };
}
function heading(title, label, right = "") {
  return '<div class="page-heading"><div><div class="eyebrow"><span class="stripes"></span>'+label+'</div><h1>'+title+'</h1></div>'+right+'</div>';
}
function controlStrip(c) {
  const s = state.series, {ourWins, oppWins} = getSeriesScore(s);
  const d = activeOpponent();
  const scoutLink = '<button class="scout-link" data-action="open-opponent">'+icon("chart")+'Scouting · '+(d?esc(d.teamName+" ("+d.shortName+")"):"Select opponent")+' '+icon("external")+'</button>';
  const tabs = s.games.map((g, i) => {
    const result = g.winner ? esc(shortTeam(g[g.winner+"Team"]))+" W" : "LIVE";
    return '<button data-game="'+i+'" aria-pressed="'+(i === c.index)+'">G'+g.gameNumber+' <small>· '+result+'</small></button>';
  }).join("");
  return '<div class="series-strip"><div class="game-tabs">'+tabs+'</div><div class="score"><strong>'+esc(s.ourTeam)+'</strong><b>'+ourWins+' — '+oppWins+'</b><strong>'+esc(s.opponentTeam)+'</strong></div>'+scoutLink+'<div class="mode-switch" aria-label="Fearless mode">'+modes.map(m => '<button data-mode="'+m+'" aria-pressed="'+(s.fearlessMode===m)+'">'+cap(m)+'</button>').join("")+'</div><div class="quick-actions"><button data-action="undo" '+(!c.editable || !c.game.stepIndex ? "disabled":"")+'>'+icon("undo")+'Undo</button><button data-action="swap" '+(!c.editable ? "disabled":"")+'>'+icon("swap")+'Swap Sides</button><button data-action="complete" '+(!c.editable || c.step ? "disabled":"")+'>'+icon("flag")+'Complete Game</button></div></div>';
}
function bans(c, side) {
  return '<div class="bans '+side+'"><span class="micro">'+side+' bans</span><div>'+c.game[side+"Bans"].map((id,i) => {
    const code = side[0].toUpperCase()+"B"+(i+1);
    return '<span class="ban-slot '+(id?"filled ":"")+(c.step?.code===code?"active":"")+'" title="'+esc(code+" · "+(nameOf(id)||"Awaiting ban"))+'">'+(id ? portrait(id) : '<span>'+code+'</span>')+'</span>';
  }).join("")+'</div></div>';
}
function turn(c) {
  const {step, game} = c;
  const turnTitle = game.winner ? esc(game[game.winner+"Team"])+" won" : step ?
    '<span>'+step.code+'</span> <i> / </i> '+esc(game[step.side+"Team"])+' '+(step.type==="pick"?"picking":"banning") : "Draft complete — record winner";
  return '<div class="broadcast-head">'+bans(c,"blue")+'<div class="turn '+(step?.side || "")+'" role="status"><div class="turn-meta"><b class="dot"></b>'+ (step ? 'STEP '+String(step.index+1).padStart(2,"0")+' / 20 <i></i> '+esc(step.phase) : 'STEP 20 / 20 · GAME '+game.gameNumber)+'</div><h2>'+turnTitle+'</h2><div class="turn-progress" aria-hidden="true">'+DRAFT_STEPS.map(s => '<b class="'+(s.index<game.stepIndex?"done":s.index===game.stepIndex?"now":"")+'"></b>').join("")+'</div></div>'+bans(c,"red")+'</div>';
}
function sidePanel(c, side) {
  const {game,step} = c, picks = game[side+"Picks"], comp = c[side];
  const team = game[side+"Team"];
  return '<section class="team-column '+side+'"><div class="team-heading"><div class="team-mark">'+esc(shortTeam(team))+'</div><div><span class="micro">'+side+' side</span><h3>'+esc(team)+'</h3></div><span class="pick-count">'+picks.filter(Boolean).length+'/5</span></div><div class="pick-list">'+picks.map((id,i) => {
    const code = side[0].toUpperCase()+(i+1), active = step?.code===code, ch = champById.get(id);
    return '<div class="pick-row '+(id?"filled":active?"active":"empty")+'"><span class="slot-code">'+code+'</span>'+(id ? portrait(id) : '<span class="placeholder">'+icon(active?"clock":"shield")+'</span>')+'<div class="pick-name">'+(id?'<strong>'+esc(nameOf(id))+'</strong><small>'+esc(ch?.roles.join(" / ") ?? "—")+' · '+esc(ch?.dmg ?? "—")+'</small>':active?'<strong>On the clock</strong><small>Awaiting pick</small>':'<span>Awaiting pick</span>')+'</div>'+(active?'<b class="dot"></b>':"")+'</div>';
  }).join("")+'</div><div class="comp-summary"><div class="micro">'+icon("chart")+' Comp summary</div><strong>'+esc(comp.identity)+'</strong><div class="damage-track"><b style="width:'+comp.damage.adPct+'%"></b><i style="width:'+comp.damage.apPct+'%"></i></div><div class="damage-values"><span>AD '+comp.damage.adPct+'%</span><span>AP '+comp.damage.apPct+'%</span></div>'+(comp.damage.warning?'<small class="warn">'+esc(comp.damage.warning)+'</small>':"")+'</div></section>';
}
function poolTiles(c) {
  const statuses = new Map();
  for (const step of DRAFT_STEPS.slice(0,c.game.stepIndex)) {
    const id = c.game[fieldsFor(step)][step.slot];
    statuses.set(id, {label: step.type.toUpperCase(), cls: step.type==="ban" ? "banned" : step.side});
  }
  const visible = champions.filter(ch => (role === "ALL" || ch.roles.includes(role))
    && (ch.name+" "+ch.id).toLowerCase().includes(search.trim().toLowerCase()) && !(hideLocked && c.unavailable.has(ch.id)));
  return visible.map(ch => {
    const locked = c.locks.get(ch.id);
    const status = statuses.get(ch.id) || (locked ? {label:"G"+locked.gameNumber, cls:"burned"} : null);
    const details = [ch.name, ch.roles.join("/"), ch.dmg];
    if (status) details.push(status.label);
    const tier = ch.tier === "S" ? '<b class="tier">S</b>' : "";
    const overlay = status
      ? '<b class="overlay '+status.cls+'">'+(locked ? icon("lock") : "")+status.label+'</b>'
      : "";
    return `<button class="champ-tile ${status ? "unavailable" : ""}"
        data-pick="${esc(ch.id)}" title="${esc(details.join(" · "))}"
        ${(!c.editable || !c.step || status) ? "disabled" : ""}>
      <span class="tile-picture">${portrait(ch.id)}${tier}${overlay}</span>
      <span class="tile-name">${esc(ch.name)}</span>
    </button>`;
  }).join("") || '<p class="no-results">No champions match these filters.</p>';
}
function pool(c) {
  return '<section class="pool"><div class="pool-title"><h3>'+icon("draft")+'Champion Pool</h3><span class="micro">'+champions.length+' champions</span></div><label class="search">'+icon("search")+'<input id="champ-search" type="search" aria-label="Search champions" placeholder="Search champion... ( / )" value="'+esc(search)+'"><kbd>/</kbd></label><div class="pool-controls"><div class="role-filter">'+["ALL",...ROLES].map(r=>'<button data-role="'+r+'" aria-pressed="'+(r===role)+'" title="'+(ROLE_LABELS[r]||"All roles")+'">'+r+'</button>').join("")+'</div><label class="hide-locked"><input type="checkbox" id="hide-locked" '+(hideLocked?"checked":"")+'>Hide Locked</label></div><div class="champ-grid">'+poolTiles(c)+'</div><div class="pool-foot"><span><b class="dot green"></b>'+champions.filter(ch=>!c.unavailable.has(ch.id)).length+' available</span><span>'+icon("lock")+' '+c.locks.size+' Fearless-locked</span></div></section>';
}
function badge(label, tone="") { return '<span class="badge '+tone+'">'+esc(label)+'</span>'; }
function panelTitle(title, sub, symbol, extra="") {
  return '<div class="panel-head"><div class="panel-icon">'+icon(symbol)+'</div><div><h2>'+title+'</h2><p>'+sub+'</p></div>'+extra+'</div>';
}
function vault(c) {
  const prior = c.series.games.slice(0,c.index);
  return '<section class="panel">'+panelTitle("Fearless Lockout Vault","Role cliff depletion &amp; burned picks","lock",'<b class="count-badge" title="Champions locked">'+c.locks.size+' locked</b>')+
    '<div class="panel-body"><h3 class="section-label">Role cliff health</h3><div class="cliffs">'+c.cliffs.map(k=>'<div class="cliff" title="'+esc(k.alertText)+'"><b class="role-tag">'+k.role+'</b><div class="cliff-meter"><b class="'+k.severity.toLowerCase()+'" style="width:'+k.depletionPct+'%"></b></div><span>'+k.remainingSTierCount+' S-tier left</span>'+badge(k.severity,k.severity.toLowerCase())+'<div class="mini-pool">'+k.topRemaining.map(id=>portrait(id)).join("")+'</div></div>').join("")+'</div><h3 class="section-label ledger-heading">Burned pool by game</h3>'+
    (prior.map(g=>'<div class="burn-game"><b class="game-tag">G'+g.gameNumber+'</b><div>'+sides.map(side=>'<div class="burn-side">'+g[side+"Picks"].filter(Boolean).map(id=>'<span class="champ-chip '+side+'" title="'+esc(g[side+"Team"])+'">'+portrait(id)+esc(nameOf(id))+'</span>').join("")+'</div>').join("")+'</div></div>').join("") || '<p class="muted">Previous game picks appear here after Game 1.</p>')+'</div></section>';
}
function powerChart(c) {
  const phases=["early","mid","late"], xs=[56,210,364], y=n=>112-n*.87;
  return '<svg class="power-chart" role="img" aria-label="'+esc("Blue power curve "+Object.values(c.blue.curve).join(", ")+"; red power curve "+Object.values(c.red.curve).join(", "))+'" viewBox="0 0 420 148">'+[25,50,75,100].map(n=>'<path d="M32 '+y(n)+'H389" stroke="#e6eaf0"/><text x="22" y="'+(y(n)+3)+'" text-anchor="end">'+n+'</text>').join("")+sides.map(side=>{
    const color = side === "blue"?"#0095ff":"#e11d48";
    const points=phases.map((p,i)=>[xs[i],y(c[side].curve[p])]);
    return '<polyline points="'+points.map(pt=>pt.join(",")).join(" ")+'" fill="none" stroke="'+color+'" stroke-width="2.5"/>'+points.map(([x,py],i)=>{
      const val = c[side].curve[phases[i]];
      const otherVal = c[side==="blue"?"red":"blue"].curve[phases[i]];
      const isHigher = val > otherVal || (val === otherVal && side === "blue");
      return '<circle cx="'+x+'" cy="'+py+'" r="3.5" fill="white" stroke="'+color+'" stroke-width="2"/><text class="node-value" x="'+(x+(side==="blue"?-10:10))+'" y="'+(py+(isHigher?-8:15))+'" text-anchor="middle" fill="'+color+'">'+val+'</text>';
    }).join("");
  }).join("")+["Early (0–15m)","Mid (15–28m)","Late (28m+)"].map((p,i)=>'<text x="'+xs[i]+'" y="143" text-anchor="middle">'+p+'</text>').join("")+'</svg>';
}
function winProbBar(c) {
  const wp = c.winProb;
  const topFactor = wp.factors[0]
    ? esc(wp.factors[0].label) + " (" + (wp.factors[0].advantage === "blue" ? "Blue" : "Red") + " +" + wp.factors[0].impact + "%)"
    : "Pro side baseline";
  return '<div class="winprob-strip" aria-label="Live draft win probability">'+
    '<span class="wp-side blue"><strong>'+esc(shortTeam(c.game.blueTeam))+'</strong> <b>'+wp.bluePct.toFixed(1)+'%</b></span>'+
    '<div class="wp-center"><div class="wp-meta"><span>LIVE DRAFT WINRATE IMPACT</span><small>'+topFactor+'</small></div><div class="wp-track"><b style="width:'+wp.bluePct+'%"></b><i style="width:'+wp.redPct+'%"></i></div></div>'+
    '<span class="wp-side red"><b>'+wp.redPct.toFixed(1)+'%</b> <strong>'+esc(shortTeam(c.game.redTeam))+'</strong></span>'+
  '</div>';
}
function copilot(c) {
  const rec = recommendNextActions({series:c.series, champions:meta.champions, champById, opponentDossier:activeOpponent()});
  const sub = rec.complete ? "Draft Complete" : "Recommended for "+rec.step.code+" ("+esc(rec.actingTeamName)+")";
  return '<section class="panel">'+panelTitle("Coach Copilot",sub,"target")+ '<div class="panel-body">'+rec.recommendations.map((r,i)=>{
    const delta = r.winrateDelta ?? 0;
    const deltaCls = delta > 0 ? "pos" : delta < 0 ? "neg" : "flat";
    const deltaTxt = (delta > 0 ? "+" : "") + delta.toFixed(1) + "% WR";
    return '<div class="rec"><b class="rank">'+String(i+1).padStart(2,"0")+'</b>'+portrait(r.championId)+'<div class="rec-main"><strong>'+esc(r.name)+'</strong><small>'+esc([r.primaryRole,r.dmg,r.tier+" TIER"].join(" · "))+'</small><div class="reasons">'+r.reasons.map(s=>'<span>'+esc(s)+'</span>').join("")+'</div></div><div class="rec-metrics"><b class="fit">'+r.score+'<small>FIT</small></b><span class="wr-delta '+deltaCls+'" title="Projected live draft win-rate impact">'+deltaTxt+'</span></div><button class="lock-in" data-pick="'+esc(r.championId)+'">Lock In '+icon("arrow")+'</button></div>';
  }).join("")+
  '<div class="telemetry-head"><h3>Three-phase power curve</h3><span class="legend"><b></b>Blue <i></i>Red</span></div>'+powerChart(c)+'<h3 class="section-label">Trait comparison</h3><div class="traits">'+Object.keys(c.blue.traits).map(t=>'<div><span>'+cap(t)+'</span><b>'+c.blue.traits[t]+'</b><div class="trait-bars"><i style="width:'+c.blue.traits[t]+'%"></i><i style="width:'+c.red.traits[t]+'%"></i></div><b>'+c.red.traits[t]+'</b></div>').join("")+'</div></div></section>';
}
function draft() {
  const c=context(inspection);
  const status = c.game.winner ? "Final" : c.step ? "Live draft" : "Draft complete";
  return heading("Draft War Room", "Series workspace",'<div class="heading-meta"><span class="live-label"><b class="dot '+(c.game.winner?"":"green")+'"></b>'+status+'</span><span>'+esc(c.series.format)+' <i>/</i> Game '+String(c.game.gameNumber).padStart(2,"0")+'</span></div>')+
    controlStrip(c)+'<section class="stage" aria-label="Broadcast draft stage">'+turn(c)+winProbBar(c)+'<div class="arena">'+sidePanel(c,"blue")+pool(c)+sidePanel(c,"red")+'</div></section>'+
    '<div class="intel-heading"><h2>Draft intelligence</h2><span class="muted">'+c.locks.size+' champions locked'+(c.index ? ' across G1'+(c.index>1?'–G'+c.index:'') : '')+'</span></div><div class="analytics">'+vault(c)+copilot(c)+'</div>';
}
function threatStatus(c, id) {
  if (c.game.blueBans.includes(id) || c.game.redBans.includes(id)) return "BANNED";
  if (c.game.bluePicks.includes(id) || c.game.redPicks.includes(id)) return "PICKED";
  return c.locks.has(id) ? "LOCKED G"+c.locks.get(id).gameNumber : "OPEN";
}
function sortedThreats(d) { return [...d.priorityThreats].sort((a,b)=>b.threatScore-a.threatScore); }
function kpi(label, value, detail="") {
  return '<div class="kpi"><span>'+label+'</span><strong>'+value+'</strong>'+detail+'</div>';
}
function scouting() {
  const d = dossiers().find(v=>v.id===selected) || dossiers()[0], c=context(state.series.activeGameIndex);
  const linked = d.id===state.opponent, m=d.macroMetrics, split=d.sideSplits;
  const counterInsights = generateHowToWinInsights(d, new Set(c.locks.keys()), c.game.gameNumber, nameOf, c.unavailable);
  const selector = dossiers().map(x=>'<button data-dossier="'+esc(x.id)+'" aria-pressed="'+(x.id===d.id)+'">'+esc(x.id==="t1-intl"?"T1 (Intl)":x.teamName)+' <small>'+esc(x.shortName)+' · '+x.record.winRate+'%</small></button>').join("");
  return heading("Macro Scouting &amp; GRID","Opponent intelligence")+
  '<div class="dossier-switch"><div>'+selector+'</div><button class="'+(linked?"linked":"primary")+'" data-action="link" '+(linked?"disabled":"")+'>'+icon(linked?"check":"target")+(linked?"Active Draft Opponent":"Set as Active Opponent")+'</button></div>'+
  '<section class="import-strip"><div><h2>'+icon("layers")+'GRID / Scrim Import</h2><p>Ingest official GRID Series State JSON exports or internal scrim packs to generate live side splits, champion threat scores, and roster pools.</p></div><div class="import-actions"><button class="primary" data-action="sample">Load Sample GRID Series (Shopify Rebellion vs C9)</button><button data-action="upload-grid">'+icon("upload")+'Upload .json</button><button data-action="paste" aria-expanded="false">Paste JSON</button></div><form id="grid-form" hidden><label>Target Team Name <small>(optional)</small><input name="target" placeholder="Most frequent team"></label><label>Series State / scrim JSON<textarea name="payload" rows="4" placeholder="Paste JSON here" required></textarea></label><button class="primary">Parse JSON</button></form><p id="grid-message" role="status" class="'+(gridError?"error":"success")+'" '+(!gridMessage?"hidden":"")+'>'+esc(gridMessage)+'</p></section>'+
  '<div class="intel-heading"><h2>'+esc(d.teamName)+'</h2><span class="muted">'+esc(d.league)+' · '+d.sampleSize+' games</span></div><div class="kpis">'+
  kpi("Overall record",d.record.wins+' <i>–</i> '+d.record.losses,'<small>'+d.record.winRate+'% win rate</small>')+
  kpi("Side win rate",split.blue.winRate+'<em>%</em> <i>/</i> '+split.red.winRate+'<em>%</em>','<div class="split-bars"><b style="width:'+split.blue.winRate+'%"></b><b style="width:'+split.red.winRate+'%"></b></div><small>Blue / Red</small>')+
  kpi("GD@15",esc((m.gd15>0?"+":"")+m.gd15.toLocaleString("en-US")))+kpi("Voidgrubs / game",m.voidgrubsAvg)+kpi("First tower",m.firstTowerPct+'<em>%</em>')+kpi("Baron control",m.baronControlPct+'<em>%</em>')+'</div>'+
  '<section class="how-to-win" aria-label="How to win counter-strategies"><div class="htw-head"><span class="eyebrow"><span class="stripes"></span>Data-backed &ldquo;How to Win&rdquo; counter-strategies</span><span class="muted">Cross-referenced with Game '+c.game.gameNumber+' Fearless lockouts ('+c.locks.size+' burned)</span></div><div class="htw-grid">'+counterInsights.map(ins=>'<article class="htw-card"><div class="htw-top"><span class="htw-tag">'+esc(ins.tag)+'</span><b class="htw-metric">'+esc(ins.metric)+'</b></div><h3>'+esc(ins.title)+'</h3><p>'+esc(ins.detail)+'</p></article>').join("")+'</div></section>'+
  '<div class="scout-details"><section class="panel">'+panelTitle("Must-Ban Priority Threats","Series availability for Game "+c.game.gameNumber,"target")+'<div class="table-scroll" tabindex="0" aria-label="Champion threat table"><table><thead><tr>'+["Champion","Player","Role","Games","Win rate","Opp ban","Threat","Series status"].map(t=>'<th>'+t+'</th>').join("")+'</tr></thead><tbody>'+
  sortedThreats(d).map(t=>{
    const status=threatStatus(c,t.championId);
    return '<tr><td><span class="person">'+portrait(t.championId)+esc(nameOf(t.championId))+'</span></td><td>'+esc(t.player)+'</td><td>'+esc(t.role)+'</td><td>'+t.games+'</td><td>'+t.winRate+'%</td><td>'+t.banRate+'%</td><td><b>'+t.threatScore+'</b><div class="threat-meter"><i style="width:'+t.threatScore+'%"></i></div></td><td>'+badge(status,status==="OPEN"?"healthy":"pinched")+'</td></tr>';
  }).join("")+'</tbody></table></div></section><section class="panel">'+panelTitle("5-Role Roster Pools","Player comfort picks","shield")+'<div class="panel-body">'+d.rosterPools.map(p=>'<div class="roster-row"><b class="role-tag">'+esc(p.role)+'</b><strong>'+esc(p.player)+'</strong><div class="roster-picks">'+p.topChamps.map(id=>'<span class="'+(c.locks.has(id)?"struck":"")+'" title="'+esc(nameOf(id)+(c.locks.has(id)?" · LOCKED G"+c.locks.get(id).gameNumber:""))+'">'+portrait(id)+'</span>').join("")+'</div></div>').join("")+'<h3 class="section-label ledger-heading">Macro tendency brief</h3><ul class="tendencies">'+d.tendencies.map(t=>'<li>'+esc(t)+'</li>').join("")+'</ul></div></section></div>';
}
function briefSections(c) {
  const d=activeOpponent();
  const htw = d ? generateHowToWinInsights(d, new Set(c.locks.keys()), c.game.gameNumber, nameOf, c.unavailable) : [];
  return [
    ["Opponent must-ban targets"+(d?" · "+d.teamName:""), d ? sortedThreats(d).slice(0,5).map(t=>[nameOf(t.championId),t.player+" · "+t.winRate+"% WR · "+threatStatus(c,t.championId)]) : [["Opponent dossier","Select a scouting dossier to link priority threats."]]],
    ["How to win · counter-strategies", htw.length ? htw.map(i=>[i.tag+" ("+i.metric+")", i.title+" — "+i.detail]) : [["Counter-strategies","Link an opponent dossier to generate match counter-strategies."]]],
    ["Role cliff priority matrix", c.cliffs.map(k=>[k.role+" · "+k.severity, k.topRemaining.map(nameOf).join(", ") || "No open meta picks"])],
    ["Fearless burned pool ledger", c.series.games.slice(0,c.index).flatMap(g=>sides.map(side=>["G"+g.gameNumber+" · "+g[side+"Team"]+" ("+cap(side)+")",g[side+"Picks"].filter(Boolean).map(nameOf).join(", ")]))],
    ["Game "+c.game.gameNumber+" draft diagnostics (Win Prob "+c.winProb.bluePct.toFixed(1)+"% / "+c.winProb.redPct.toFixed(1)+"%)", sides.flatMap(side=>{
      const comp=c[side], team=c.game[side+"Team"];
      return [[cap(side)+" · "+team,comp.identity],["Bans",c.game[side+"Bans"].filter(Boolean).map(nameOf).join(", ")||"None"],["Picks",c.game[side+"Picks"].filter(Boolean).map(nameOf).join(", ")||"None"],["Damage & curve","AD "+comp.damage.adPct+"% / AP "+comp.damage.apPct+"% · Early "+comp.curve.early+" / Mid "+comp.curve.mid+" / Late "+comp.curve.late+(comp.damage.warning?" · "+comp.damage.warning:"")]];
    })],
  ];
}
function matchInfo() {
  const s=state.series, {ourWins,oppWins}=getSeriesScore(s);
  return s.format+" · "+cap(s.fearlessMode)+(s.fearlessMode==="standard"?"":" Fearless")+" · Score "+ourWins+" – "+oppWins+" · Patch "+meta.patch;
}
function markdown() {
  const c=context(state.series.activeGameIndex);
  return "# "+c.series.ourTeam+" vs "+c.series.opponentTeam+"\n\n"+matchInfo()+"\n\n"+briefSections(c).map(([title,rows])=>"## "+title+"\n"+(rows.map(([a,b])=>"- **"+a+"** — "+b).join("\n")||"No previous games.")).join("\n\n")+"\n\n## Coach intermission notes\n"+(c.game.notes || "—");
}
function prep() {
  const c=context(state.series.activeGameIndex);
  return heading("On-Stage Prep Sheet","Matchday brief")+
    '<div class="prep-actions"><button class="primary" data-action="print">'+icon("print")+'Print / Export PDF</button><button data-action="copy">'+icon("copy")+'Copy Markdown Brief</button><button data-action="export">'+icon("download")+'Export Series JSON</button><button data-action="import">'+icon("upload")+'Import Series JSON</button></div>'+
    '<article class="brief"><div class="brief-header"><div class="eyebrow"><span class="stripes"></span>FearlessDesk / Match brief</div><h2>'+esc(c.series.ourTeam)+' <i>vs</i> '+esc(c.series.opponentTeam)+'</h2><p>'+esc(matchInfo())+'</p></div><div class="brief-grid">'+briefSections(c).map(([title, rows])=>'<section><h3>'+esc(title)+'</h3><dl>'+rows.map(([a,b])=>'<div><dt>'+esc(a)+'</dt><dd>'+esc(b)+'</dd></div>').join("")+'</dl>'+(!rows.length?'<p>No previous games.</p>':"")+'</section>').join("")+'</div><section class="notes"><label for="coach-notes">Coach intermission notes</label><textarea rows="3" id="coach-notes" placeholder="Add notes for the next intermission…">'+esc(c.game.notes)+'</textarea><p id="print-notes">'+esc(c.game.notes)+'</p></section></article>';
}
function render() {
  document.querySelectorAll("nav [data-view]").forEach(b=>{
    if(b.dataset.view===view) b.setAttribute("aria-current","page");
    else b.removeAttribute("aria-current");
  });
  document.title = "FearlessDesk — "+({draft:"Draft War Room",scouting:"Macro Scouting & GRID",prep:"On-Stage Prep Sheet"})[view];
  zone.innerHTML = view==="draft"?draft():view==="scouting"?scouting():prep();
}
function setView(next) {
  view=next;
  render();
  window.scrollTo(0,0);
}
function useSeries(bundle) {
  state=bundle;
  selected=state.opponent || BENCHMARK_DOSSIERS[0].id;
  inspection=state.series.activeGameIndex;
  role="ALL"; search=""; hideLocked=false;
  gridMessage="";
  save();
  setView("draft");
}
function modal(title, body) {
  dialog.innerHTML='<div class="modal-head"><h2 id="dialog-title">'+title+'</h2><button class="icon-btn" data-action="close" aria-label="Close">'+icon("cross")+'</button></div>'+body;
  dialog.showModal();
}
function newSeries() {
  modal("New series",'<form id="new-series"><div class="field-pair"><label>Series format<select name="format"><option>Bo1</option><option>Bo3</option><option selected>Bo5</option></select></label><label>Fearless mode<select name="fearlessMode">'+modes.map(m=>'<option value="'+m+'">'+cap(m)+'</option>').join("")+'</select></label></div><label>Our team<input name="ourTeam" value="Cloud9 Kia" maxlength="60" required></label><label>Opponent team<input name="opponentTeam" value="FlyQuest" maxlength="60" required></label><label>Our Game 1 side<select name="ourSideGame1"><option value="blue">Blue side</option><option value="red">Red side</option></select></label><p class="error form-error" role="alert"></p><div class="modal-actions"><button type="button" data-action="close">Cancel</button><button class="primary">Start Series</button></div></form>');
}
function importGrid(raw, target="") {
  const d=parseGridOrScrimJson(raw,target);
  if (!d.sampleSize) throw new Error("No games found for that target team.");
  if (!validateDossier(d)) throw new Error("Check the team, player, and numeric fields in this file.");
  const prior=state.imports.find(x=>x.teamName===d.teamName);
  if (prior) d.id=prior.id;
  state.imports=[...state.imports.filter(x=>x.id!==d.id),d];
  selected=d.id;
  gridMessage="Parsed "+d.sampleSize+" GRID games for "+d.teamName;
  gridError=false;
  save();
  render();
}
function showGridError(err) {
  gridMessage=err.message || "Could not parse JSON.";
  gridError=true;
  const el=$("#grid-message");
  if (el) { el.hidden=false; el.className="error"; el.textContent=gridMessage; }
}
async function copyBrief() {
  const brief=markdown();
  try { await navigator.clipboard.writeText(brief); }
  catch {
    const field=document.createElement("textarea");
    field.value=brief;
    document.body.append(field);
    field.select();
    const copied=document.execCommand("copy");
    field.remove();
    if (!copied) throw new Error("Clipboard unavailable. Allow clipboard access and try again.");
  }
  notify("Markdown brief copied");
}
function exportJson() {
  const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)], {type:"application/json"}));
  const a=document.createElement("a");
  a.href=url;
  a.download="fearlessdesk-"+state.series.format.toLowerCase()+"-g"+activeGame().gameNumber+".json";
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function canEdit() { return view==="draft" && inspection===state.series.activeGameIndex && !activeGame().winner; }
function updateDraft(next) {
  const scroll=$(".champ-grid")?.scrollTop ?? 0;
  state.series=next;
  save(); render();
  $(".champ-grid").scrollTop=scroll;
}
function undo() {
  if(canEdit() && activeGame().stepIndex) updateDraft(undoDraftAction(state.series));
}
function recordWinner(side) {
  if (!canEdit() || activeGame().stepIndex!==20 || !sides.includes(side)) return;
  const current=state.series, next=advanceToNextGame(current,side,true);
  const score=getSeriesScore(next);
  if (Math.max(score.ourWins,score.oppWins)>current.maxGames/2) {
    next.games.length=current.games.length;
    next.activeGameIndex=current.activeGameIndex;
  }
  inspection=next.activeGameIndex;
  dialog.close();
  search=""; role="ALL";
  updateDraft(next);
  notify(next.games[inspection].winner ? "Series complete" : "Game "+(inspection+1)+" is ready");
}
const actions = {
  new: newSeries, close: ()=>dialog.close(), reset: ()=>{
    modal("Reset Bo5 G3 demo?",'<p>Replace this series with Cloud9 Kia vs FlyQuest at Game 3. Export the current series from the prep sheet to keep a copy.</p><div class="modal-actions"><button data-action="close">Cancel</button><button class="primary" data-action="confirm-reset">Reset Demo</button></div>');
  },
  "confirm-reset": ()=>{ dialog.close(); useSeries({...demo(),imports:state.imports}); },
  undo, swap: ()=>{
    if(!canEdit()) return;
    const g=activeGame();
    [g.blueTeam,g.redTeam]=[g.redTeam,g.blueTeam];
    updateDraft(state.series);
  },
  complete: ()=>{
    if(!canEdit() || activeGame().stepIndex!==20) return;
    const g=activeGame();
    modal("Record Game "+g.gameNumber+" winner",'<p>Choose the winning team. Sides alternate for the next game if the series continues.</p><div class="winner-buttons">'+sides.map(side=>'<button data-winner="'+side+'"><b>'+cap(side)+' Win</b>'+esc(g[side+"Team"])+'</button>').join("")+'</div>');
  },
  "open-opponent": ()=>{selected=state.opponent || selected; setView("scouting");},
  link: ()=>{state.opponent=selected; save(); render(); notify("Draft opponent dossier linked");},
  sample: ()=>importGrid(SAMPLE_GRID_SERIES_JSON,"Shopify Rebellion"),
  "upload-grid": ()=>$("#grid-file").click(),
  paste: ()=>{
    const form=$("#grid-form");
    form.hidden=!form.hidden;
    $('[data-action="paste"]').setAttribute("aria-expanded",String(!form.hidden));
    if(!form.hidden) form.elements.payload.focus();
  },
  print: ()=>window.print(), copy: copyBrief, export: exportJson, import: ()=>$("#series-file").click(),
};
document.addEventListener("click", async e=>{
  const b=e.target.closest("button");
  if(!b || b.disabled) return;
  const data=b.dataset;
  try {
    if(data.view) return setView(data.view);
    if(data.game!==undefined) { inspection=Number(data.game); search=""; render(); }
    if(data.mode && modes.includes(data.mode)) { state.series.fearlessMode=data.mode; save(); render(); }
    if(data.role) { role=data.role; render(); $('[data-role="'+role+'"]').focus({preventScroll:true}); }
    if(data.pick && canEdit() && activeGame().stepIndex<20 && champById.has(data.pick)) updateDraft(applyDraftAction(state.series,data.pick));
    if(data.dossier) { selected=data.dossier; gridMessage=""; render(); }
    if(data.winner) recordWinner(data.winner);
    if(data.action) await actions[data.action]?.();
  } catch(err) { notify(err.message); }
});
document.addEventListener("input", e=>{
  if(e.target.id==="champ-search") {
    search=e.target.value;
    $(".champ-grid").innerHTML=poolTiles(context(inspection));
    $(".champ-grid").scrollTop=0;
  }
  if(e.target.id==="coach-notes") {
    activeGame().notes=e.target.value;
    $("#print-notes").textContent=e.target.value;
    save();
  }
});
document.addEventListener("change",async e=>{
  if(e.target.id==="hide-locked") {
    hideLocked=e.target.checked;
    $(".champ-grid").innerHTML=poolTiles(context(inspection));
  }
  if(!["grid-file","series-file"].includes(e.target.id)) return;
  const file=e.target.files?.[0];
  if(!file) return;
  const isGrid=e.target.id==="grid-file", target=$("#grid-form")?.elements.target.value || "";
  e.target.value="";
  try {
    const raw=await file.text();
    if(isGrid) importGrid(raw,target);
    else { useSeries(readBundle(JSON.parse(raw))); notify("Series imported"); }
  } catch(err) { if(isGrid) showGridError(err); else notify(err.message); }
});
document.addEventListener("submit", e=>{
  e.preventDefault();
  const form=e.target;
  if(form.id==="grid-form") {
    try { importGrid(form.elements.payload.value,form.elements.target.value); }
    catch(err) { showGridError(err); }
  }
  if(form.id==="new-series") {
    const options=Object.fromEntries(new FormData(form));
    options.ourTeam=options.ourTeam.trim(); options.opponentTeam=options.opponentTeam.trim();
    if(!options.ourTeam || !options.opponentTeam || options.ourTeam.toLowerCase()===options.opponentTeam.toLowerCase()) {
      form.querySelector(".form-error").textContent="Enter two different team names."; return;
    }
    const opponent=dossiers().find(d=>d.teamName.toLowerCase()===options.opponentTeam.toLowerCase());
    dialog.close();
    useSeries({series:createSeries(options),imports:state.imports,opponent:opponent?.id || null});
  }
});
document.addEventListener("keydown", e=>{
  if(dialog.open || view!=="draft") return;
  const editing=e.target.matches("input, textarea, select, [contenteditable=true]");
  if(e.key==="Escape" && search) {
    search=""; $("#champ-search").value=""; $(".champ-grid").innerHTML=poolTiles(context(inspection)); return;
  }
  if(editing) return;
  if(e.key==="/" && !e.ctrlKey && !e.metaKey) { e.preventDefault(); $("#champ-search").focus(); }
  if((e.ctrlKey||e.metaKey) && !e.shiftKey && e.key.toLowerCase()==="z") { e.preventDefault(); undo(); }
});
installRoster(meta);
render();
loadLiveChampions().then(result=>{
  if(!result.live || !result.champions.length) return;
  installRoster(result);
  if (view==="scouting" && $("#grid-form") && !$("#grid-form").hidden) return;
  const focus=document.activeElement?.id, pos=document.activeElement?.selectionStart;
  const gridScroll=$(".champ-grid")?.scrollTop ?? 0;
  render();
  const field=focus && document.getElementById(focus);
  if(field && zone.contains(field)) {
    field.focus({preventScroll:true});
    if(typeof pos==="number" && field.setSelectionRange) field.setSelectionRange(pos,pos);
  }
  if($(".champ-grid")) $(".champ-grid").scrollTop=gridScroll;
});
