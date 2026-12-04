// Pro League of Legends competitive meta profiles merged dynamically with LIVE Riot Data Dragon (16.23.1+).
// Every champion gets roles, flex status, damage split, tactical traits, early/mid/late power curve, and pro tier.

export const ROLES = ["TOP", "JGL", "MID", "BOT", "SUP"];

export const ROLE_LABELS = {
  TOP: "Top",
  JGL: "Jungle",
  MID: "Mid",
  BOT: "Bot",
  SUP: "Support",
};

// Curated pro-play competitive profiles (LCK / LTA / LEC Fearless Draft staples).
// Format: { roles, dmg: 'AD'|'AP'|'MIXED', tier: 'S'|'A'|'B', traits: [engage, frontline, waveclear, pick, peel, scaling], curve: [early, mid, late] }
export const PRO_CHAMPION_PROFILES = {
  // TOP
  KSante: { roles: ["TOP"], dmg: "AD", tier: "S", traits: [78, 95, 65, 72, 74, 82], curve: [66, 86, 84] },
  Rumble: { roles: ["TOP", "MID"], dmg: "AP", tier: "S", traits: [82, 54, 86, 62, 42, 76], curve: [88, 90, 74] },
  Ambessa: { roles: ["TOP", "JGL"], dmg: "AD", tier: "S", traits: [86, 76, 70, 80, 48, 84], curve: [74, 88, 86] },
  Renekton: { roles: ["TOP"], dmg: "AD", tier: "A", traits: [76, 80, 74, 78, 45, 58], curve: [92, 82, 54] },
  Gnar: { roles: ["TOP"], dmg: "AD", tier: "S", traits: [88, 78, 72, 66, 56, 82], curve: [76, 88, 82] },
  Jax: { roles: ["TOP", "JGL"], dmg: "MIXED", tier: "A", traits: [72, 74, 62, 76, 48, 92], curve: [66, 82, 94] },
  Ornn: { roles: ["TOP"], dmg: "MIXED", tier: "A", traits: [92, 96, 68, 60, 70, 90], curve: [60, 82, 94] },
  Aatrox: { roles: ["TOP"], dmg: "AD", tier: "A", traits: [72, 82, 74, 64, 46, 76], curve: [78, 88, 74] },
  Jayce: { roles: ["TOP", "MID"], dmg: "AD", tier: "S", traits: [36, 30, 86, 66, 40, 74], curve: [90, 88, 70] },
  Gragas: { roles: ["TOP", "JGL", "SUP"], dmg: "AP", tier: "A", traits: [84, 80, 72, 76, 82, 72], curve: [74, 84, 74] },
  Aurora: { roles: ["TOP", "MID"], dmg: "AP", tier: "S", traits: [82, 42, 84, 84, 44, 84], curve: [80, 90, 82] },
  Sion: { roles: ["TOP"], dmg: "AD", tier: "A", traits: [84, 96, 80, 58, 60, 82], curve: [66, 82, 84] },
  Camille: { roles: ["TOP"], dmg: "AD", tier: "A", traits: [80, 62, 58, 92, 42, 88], curve: [70, 84, 88] },
  Gwen: { roles: ["TOP"], dmg: "AP", tier: "A", traits: [54, 64, 74, 58, 52, 94], curve: [62, 82, 96] },
  Kennen: { roles: ["TOP"], dmg: "AP", tier: "A", traits: [90, 42, 74, 64, 48, 80], curve: [80, 88, 78] },
  Poppy: { roles: ["TOP", "JGL", "SUP"], dmg: "AD", tier: "A", traits: [76, 86, 62, 76, 92, 68], curve: [84, 82, 66] },
  Mordekaiser: { roles: ["TOP"], dmg: "AP", tier: "B", traits: [58, 82, 74, 68, 48, 76], curve: [72, 82, 74] },
  Galio: { roles: ["MID", "SUP", "TOP"], dmg: "AP", tier: "A", traits: [88, 84, 82, 76, 82, 76], curve: [76, 86, 76] },

  // JUNGLE
  Vi: { roles: ["JGL"], dmg: "AD", tier: "S", traits: [94, 78, 62, 92, 54, 68], curve: [84, 88, 68] },
  Sejuani: { roles: ["JGL"], dmg: "AP", tier: "S", traits: [92, 94, 66, 80, 74, 74], curve: [78, 86, 74] },
  Maokai: { roles: ["JGL", "SUP"], dmg: "AP", tier: "S", traits: [92, 90, 68, 84, 78, 78], curve: [76, 88, 80] },
  Skarner: { roles: ["JGL", "TOP"], dmg: "AD", tier: "S", traits: [92, 94, 68, 84, 74, 80], curve: [80, 88, 78] },
  XinZhao: { roles: ["JGL"], dmg: "AD", tier: "S", traits: [86, 78, 62, 80, 56, 66], curve: [90, 84, 64] },
  MonkeyKing: { roles: ["JGL", "TOP"], dmg: "AD", tier: "S", traits: [90, 76, 64, 78, 52, 78], curve: [78, 90, 76] },
  Viego: { roles: ["JGL"], dmg: "AD", tier: "S", traits: [68, 60, 70, 82, 42, 86], curve: [76, 88, 86] },
  Zyra: { roles: ["JGL", "SUP"], dmg: "AP", tier: "A", traits: [64, 28, 88, 76, 64, 78], curve: [86, 84, 74] },
  Nidalee: { roles: ["JGL"], dmg: "AP", tier: "A", traits: [36, 28, 76, 76, 56, 66], curve: [94, 82, 60] },
  LeeSin: { roles: ["JGL"], dmg: "AD", tier: "A", traits: [82, 62, 62, 88, 56, 60], curve: [92, 82, 58] },
  Nocturne: { roles: ["JGL"], dmg: "AD", tier: "A", traits: [86, 64, 72, 92, 40, 68], curve: [78, 88, 66] },
  JarvanIV: { roles: ["JGL"], dmg: "AD", tier: "A", traits: [92, 78, 64, 84, 52, 68], curve: [86, 84, 66] },
  Lillia: { roles: ["JGL"], dmg: "AP", tier: "A", traits: [76, 54, 84, 68, 46, 86], curve: [70, 86, 88] },
  Ivern: { roles: ["JGL"], dmg: "AP", tier: "A", traits: [56, 52, 64, 64, 94, 82], curve: [76, 86, 82] },
  Pantheon: { roles: ["JGL", "SUP", "TOP"], dmg: "AD", tier: "A", traits: [84, 66, 66, 90, 56, 64], curve: [92, 82, 62] },
  Naafiri: { roles: ["JGL", "MID"], dmg: "AD", tier: "A", traits: [72, 48, 72, 88, 34, 76], curve: [80, 86, 74] },

  // MID
  Azir: { roles: ["MID"], dmg: "AP", tier: "S", traits: [82, 42, 94, 70, 64, 96], curve: [72, 86, 96] },
  Orianna: { roles: ["MID"], dmg: "AP", tier: "S", traits: [84, 34, 92, 68, 74, 90], curve: [80, 88, 90] },
  Taliyah: { roles: ["MID", "JGL"], dmg: "AP", tier: "S", traits: [74, 38, 90, 86, 66, 82], curve: [82, 90, 80] },
  Ahri: { roles: ["MID"], dmg: "AP", tier: "S", traits: [74, 36, 86, 92, 52, 78], curve: [80, 88, 76] },
  Yone: { roles: ["MID", "TOP"], dmg: "MIXED", tier: "S", traits: [86, 56, 82, 80, 42, 92], curve: [68, 86, 92] },
  Sylas: { roles: ["MID", "TOP"], dmg: "AP", tier: "S", traits: [82, 66, 72, 84, 48, 84], curve: [74, 90, 82] },
  Corki: { roles: ["MID", "BOT"], dmg: "MIXED", tier: "S", traits: [42, 32, 90, 60, 42, 88], curve: [82, 90, 86] },
  Syndra: { roles: ["MID"], dmg: "AP", tier: "A", traits: [64, 28, 88, 88, 60, 86], curve: [80, 88, 86] },
  Viktor: { roles: ["MID"], dmg: "AP", tier: "A", traits: [58, 32, 94, 62, 54, 94], curve: [74, 86, 94] },
  Hwei: { roles: ["MID"], dmg: "AP", tier: "A", traits: [64, 28, 94, 72, 68, 86], curve: [80, 88, 84] },
  Leblanc: { roles: ["MID"], dmg: "AP", tier: "A", traits: [62, 26, 74, 94, 38, 72], curve: [88, 86, 68] },
  Akali: { roles: ["MID", "TOP"], dmg: "AP", tier: "A", traits: [70, 44, 68, 88, 36, 80], curve: [72, 90, 78] },
  Tristana: { roles: ["MID", "BOT"], dmg: "AD", tier: "A", traits: [54, 32, 86, 68, 52, 88], curve: [84, 86, 88] },
  Smolder: { roles: ["MID", "BOT"], dmg: "MIXED", tier: "A", traits: [36, 28, 88, 48, 46, 98], curve: [56, 78, 98] },
  Ryze: { roles: ["MID"], dmg: "AP", tier: "A", traits: [66, 56, 92, 78, 50, 90], curve: [70, 88, 90] },
  TwistedFate: { roles: ["MID"], dmg: "AP", tier: "A", traits: [72, 34, 86, 94, 52, 74], curve: [84, 88, 72] },
  Mel: { roles: ["MID", "SUP"], dmg: "AP", tier: "A", traits: [56, 30, 90, 76, 68, 84], curve: [80, 86, 84] },

  // BOT
  Varus: { roles: ["BOT"], dmg: "MIXED", tier: "S", traits: [78, 28, 86, 82, 46, 78], curve: [92, 86, 76] },
  Kalista: { roles: ["BOT"], dmg: "AD", tier: "S", traits: [74, 32, 76, 74, 72, 64], curve: [96, 84, 60] },
  Kaisa: { roles: ["BOT"], dmg: "MIXED", tier: "S", traits: [64, 32, 78, 82, 42, 92], curve: [72, 88, 92] },
  Ezreal: { roles: ["BOT"], dmg: "MIXED", tier: "S", traits: [38, 32, 82, 62, 54, 82], curve: [84, 90, 80] },
  Ashe: { roles: ["BOT", "SUP"], dmg: "AD", tier: "S", traits: [90, 28, 78, 92, 66, 78], curve: [88, 86, 78] },
  Xayah: { roles: ["BOT"], dmg: "AD", tier: "S", traits: [52, 34, 84, 58, 76, 90], curve: [74, 86, 90] },
  Jhin: { roles: ["BOT"], dmg: "AD", tier: "A", traits: [66, 26, 78, 90, 52, 78], curve: [84, 86, 78] },
  Zeri: { roles: ["BOT"], dmg: "AD", tier: "A", traits: [54, 34, 84, 58, 48, 94], curve: [66, 84, 94] },
  Jinx: { roles: ["BOT"], dmg: "AD", tier: "A", traits: [46, 26, 88, 56, 48, 96], curve: [68, 84, 96] },
  Lucian: { roles: ["BOT"], dmg: "AD", tier: "A", traits: [48, 30, 80, 74, 42, 72], curve: [92, 86, 70] },
  MissFortune: { roles: ["BOT"], dmg: "AD", tier: "A", traits: [68, 28, 82, 60, 44, 80], curve: [86, 88, 78] },
  Ziggs: { roles: ["BOT", "MID"], dmg: "AP", tier: "A", traits: [40, 24, 96, 52, 50, 82], curve: [86, 90, 80] },
  Aphelios: { roles: ["BOT"], dmg: "AD", tier: "A", traits: [56, 28, 84, 54, 48, 96], curve: [68, 84, 96] },
  Sivir: { roles: ["BOT"], dmg: "AD", tier: "A", traits: [66, 30, 96, 48, 58, 90], curve: [72, 84, 92] },
  Caitlyn: { roles: ["BOT"], dmg: "AD", tier: "A", traits: [44, 24, 86, 72, 48, 86], curve: [92, 80, 88] },
  Yunara: { roles: ["BOT"], dmg: "AD", tier: "A", traits: [52, 30, 82, 62, 48, 90], curve: [74, 86, 90] },

  // SUPPORT
  Rell: { roles: ["SUP"], dmg: "AP", tier: "S", traits: [98, 92, 46, 82, 78, 76], curve: [82, 92, 78] },
  Nautilus: { roles: ["SUP"], dmg: "AP", tier: "S", traits: [96, 88, 44, 92, 74, 68], curve: [88, 86, 68] },
  Rakan: { roles: ["SUP"], dmg: "AP", tier: "S", traits: [96, 72, 46, 86, 84, 80], curve: [80, 92, 82] },
  Alistar: { roles: ["SUP"], dmg: "AP", tier: "S", traits: [94, 94, 42, 80, 86, 76], curve: [80, 90, 78] },
  Leona: { roles: ["SUP"], dmg: "AP", tier: "S", traits: [96, 92, 40, 88, 74, 72], curve: [86, 88, 72] },
  Renata: { roles: ["SUP"], dmg: "AP", tier: "S", traits: [76, 44, 52, 68, 96, 88], curve: [78, 88, 88] },
  Braum: { roles: ["SUP"], dmg: "AP", tier: "A", traits: [74, 90, 42, 64, 96, 78], curve: [80, 86, 80] },
  Neeko: { roles: ["SUP", "MID"], dmg: "AP", tier: "S", traits: [92, 48, 78, 86, 60, 76], curve: [88, 88, 74] },
  Karma: { roles: ["SUP", "MID"], dmg: "AP", tier: "A", traits: [56, 36, 82, 62, 88, 72], curve: [94, 82, 70] },
  Lulu: { roles: ["SUP"], dmg: "AP", tier: "A", traits: [46, 34, 54, 52, 98, 88], curve: [82, 86, 88] },
  Thresh: { roles: ["SUP"], dmg: "AP", tier: "A", traits: [82, 74, 46, 90, 92, 76], curve: [84, 86, 76] },
  Bard: { roles: ["SUP"], dmg: "AP", tier: "A", traits: [84, 62, 50, 90, 78, 80], curve: [82, 88, 80] },
  TahmKench: { roles: ["SUP", "TOP"], dmg: "AP", tier: "A", traits: [64, 92, 54, 58, 96, 80], curve: [76, 86, 80] },
  Nami: { roles: ["SUP"], dmg: "AP", tier: "A", traits: [72, 34, 52, 70, 90, 76], curve: [88, 84, 74] },
  Milio: { roles: ["SUP"], dmg: "AP", tier: "A", traits: [42, 32, 48, 42, 98, 92], curve: [76, 84, 92] },
  Pyke: { roles: ["SUP"], dmg: "AD", tier: "B", traits: [74, 34, 46, 96, 48, 56], curve: [94, 78, 52] },
  Blitzcrank: { roles: ["SUP"], dmg: "AP", tier: "B", traits: [78, 72, 40, 98, 58, 66], curve: [84, 82, 66] },
};

function inferFromDataDragon(raw) {
  const tags = raw.tags || [];
  const info = raw.info || {};
  const range = Number(raw.stats?.attackrange || 175);
  const attack = Number(info.attack || 5);
  const magic = Number(info.magic || 5);
  const defense = Number(info.defense || 5);

  const roles = [];
  if (tags.includes("Marksman")) roles.push("BOT");
  if (tags.includes("Support")) roles.push("SUP");
  if (tags.includes("Mage")) roles.push("MID");
  if (tags.includes("Assassin")) roles.push(roles.length ? "JGL" : "MID");
  if (tags.includes("Tank")) roles.push(range <= 200 ? "TOP" : "SUP");
  if (tags.includes("Fighter")) roles.push(roles.includes("TOP") ? "JGL" : "TOP");
  if (!roles.length) roles.push("MID");

  const dmg = magic >= attack + 2 ? "AP" : attack >= magic + 2 ? "AD" : "MIXED";
  const frontline = Math.min(95, Math.max(22, defense * 9 + (tags.includes("Tank") ? 20 : 0)));
  const engage = Math.min(92, Math.max(30, (tags.includes("Tank") ? 72 : 48) + defense * 2));
  const waveclear = Math.min(92, Math.max(40, (tags.includes("Mage") || tags.includes("Marksman") ? 78 : 58)));
  const pick = Math.min(92, Math.max(42, (tags.includes("Assassin") ? 84 : 60)));
  const peel = Math.min(92, Math.max(36, (tags.includes("Support") ? 84 : 46)));
  const scaling = Math.min(92, Math.max(58, (tags.includes("Marksman") || tags.includes("Mage") ? 82 : 70)));

  return {
    roles: [...new Set(roles)].slice(0, 2),
    dmg,
    tier: "B",
    traits: [engage, frontline, waveclear, pick, peel, scaling],
    curve: [74, 78, 76],
  };
}

export function normalizeChampion(raw, patch) {
  const meta = PRO_CHAMPION_PROFILES[raw.id] || inferFromDataDragon(raw);
  return {
    id: raw.id,
    name: raw.name || raw.id,
    title: raw.title || "",
    roles: meta.roles,
    primaryRole: meta.roles[0],
    isFlex: meta.roles.length > 1,
    dmg: meta.dmg,
    tier: meta.tier,
    traits: {
      engage: meta.traits[0],
      frontline: meta.traits[1],
      waveclear: meta.traits[2],
      pick: meta.traits[3],
      peel: meta.traits[4],
      scaling: meta.traits[5],
    },
    curve: {
      early: meta.curve[0],
      mid: meta.curve[1],
      late: meta.curve[2],
    },
    tags: raw.tags || [],
    iconUrl: patch
      ? `https://ddragon.leagueoflegends.com/cdn/${patch}/img/champion/${raw.image?.full || `${raw.id}.png`}`
      : "",
    splashUrl: `https://ddragon.leagueoflegends.com/cdn/img/champion/splash/${raw.id}_0.jpg`,
  };
}

// Offline/test fallback roster built cleanly from curated pro profiles
export function buildFallbackChampions(patch = "16.23.1") {
  return Object.keys(PRO_CHAMPION_PROFILES)
    .sort()
    .map((id) =>
      normalizeChampion(
        {
          id,
          name: id
            .replace("MonkeyKing", "Wukong")
            .replace("Leblanc", "LeBlanc")
            .replace("KSante", "K'Sante")
            .replace("Kaisa", "Kai'Sa")
            .replace("XinZhao", "Xin Zhao")
            .replace("LeeSin", "Lee Sin")
            .replace("JarvanIV", "Jarvan IV")
            .replace("TwistedFate", "Twisted Fate")
            .replace("MissFortune", "Miss Fortune")
            .replace("TahmKench", "Tahm Kench"),
          title: "Pro Meta Staple",
          tags: [],
          image: { full: `${id}.png` },
        },
        patch
      )
    );
}

export async function loadLiveChampions() {
  try {
    const vRes = await fetch("https://ddragon.leagueoflegends.com/api/versions.json");
    if (!vRes.ok) throw new Error(`DDragon versions ${vRes.status}`);
    const versions = await vRes.json();
    const patch = versions[0] || "16.23.1";
    const cRes = await fetch(`https://ddragon.leagueoflegends.com/cdn/${patch}/data/en_US/champion.json`);
    if (!cRes.ok) throw new Error(`DDragon champions ${cRes.status}`);
    const payload = await cRes.json();
    const list = Object.values(payload.data || {})
      .map((raw) => normalizeChampion(raw, patch))
      .sort((a, b) => {
        const tierRank = { S: 0, A: 1, B: 2 };
        const td = (tierRank[a.tier] ?? 2) - (tierRank[b.tier] ?? 2);
        return td !== 0 ? td : a.name.localeCompare(b.name);
      });
    return { live: true, patch, champions: list };
  } catch (err) {
    return {
      live: false,
      patch: "16.23.1",
      error: err.message,
      champions: buildFallbackChampions("16.23.1"),
    };
  }
}
