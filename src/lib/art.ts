// The manifest without notes or sources (npm run art:slim): this file runs in
// the browser on every page.
import manifest from "../../content/art/portraits.browser.json";
import type { PlaceholderKind, PortraitAsset } from "./content/schema";
import { SHOW_DRAFTS } from "./drafts";
import {
  LABEL_SKETCHES,
  LABEL_STAND_INS,
  LABEL_TAKES,
  NAME_SKETCHES,
  NAME_STAND_INS,
  NAME_TAKES,
} from "./speaker-stand-ins";
import { GOD_LABEL } from "./speech-tags";

const portraits = new Map(
  manifest.portraits.map((p) => {
    // Checked by the content loader (npm run validate); no zod in the browser.
    const asset = p as PortraitAsset;
    return [asset.id, asset] as const;
  }),
);

/**
 * The finished Pro paintings were retired (Rob, 2026-12-09: one sketch
 * style). Their ids still work everywhere ("moses", "jesus"): each gives its
 * own sketch, or its stand-in. Jesus's stand-in is his own sketch.
 */
let retired: Map<string, string> | undefined;

/** The portrait an id draws: itself, or a retired painting's sketch. */
function live(id: string): string {
  if (!retired) {
    retired = new Map();
    for (const p of portraits.values())
      if (p.retired) {
        const to = namedSketch(p.sketch) ?? standIn(p.standIn);
        if (to) retired.set(p.id, to);
      }
  }
  return retired.get(id) ?? id;
}

export function getPortrait(id: string | undefined): PortraitAsset | undefined {
  const p = id ? portraits.get(live(id)) : undefined;
  return p?.retired ? undefined : p;
}

/** Every portrait on the site: the retired paintings and poses left out. */
export function allPortraits(): PortraitAsset[] {
  return [...portraits.values()].filter((p) => !p.retired && !p.pose);
}

/** The speaking poses, each with the portrait it belongs to. */
export function speakingPoses(): { pose: PortraitAsset; of: PortraitAsset }[] {
  return allPortraits().flatMap((of) => {
    const pose = of.speaking ? portraits.get(of.speaking) : undefined;
    return pose ? [{ pose, of }] : [];
  });
}

/** The speaking pose a portrait id draws, if it has one. */
export function speakingPose(id: string | undefined): string | undefined {
  const p = getPortrait(id);
  const pose = p?.speaking ? portraits.get(p.speaking) : undefined;
  return pose && (pose.review === "approved" || SHOW_DRAFTS)
    ? pose.id
    : undefined;
}

export function portraitSrc(
  id: string,
  variant: "medallion" | "medallion-sm" | "bust" | "face" | "painted",
) {
  return `/art/portraits/${live(id)}-${variant}.webp`;
}

/**
 * The stand-in medallion for a kind (an unfinished, faceless painting), or
 * undefined if there is none. Stand-ins awaiting Rob's review show while
 * drafts do (SHOW_DRAFTS).
 */
export function standIn(
  kind: PlaceholderKind | undefined,
  seed?: string,
): string | undefined {
  const p = kind && portraits.get(`placeholder-${kind}`);
  if (!p || !(p.review === "approved" || SHOW_DRAFTS)) return undefined;
  return seed ? standInTake(p.id, seed) : p.id;
}

/**
 * A painting's own sketch (its `sketch` id), or any portrait id chosen by
 * hand, or undefined while it is missing or awaiting review with drafts
 * hidden; the generic stand-in shows then.
 */
export function namedSketch(id: string | undefined): string | undefined {
  const p = id && portraits.get(id);
  if (!p || !(p.review === "approved" || SHOW_DRAFTS)) return undefined;
  return p.id;
}

/**
 * A stand-in with more takes ("placeholder-man-b", the Flash take not
 * chosen first, or "-c" on from a study sheet) spreads them across the
 * people who use it, picked by their id so each always gets the same one (Rob, 2026-12-09: more variety
 * among the stand-ins).
 */
export function standInTake(id: string, seed: string): string {
  const takes = [id, ...TAKE_LETTERS.map((l) => `${id}-${l}`)].filter(
    (t, i) => {
      const p = portraits.get(t);
      return i === 0 || (p && (p.review === "approved" || SHOW_DRAFTS));
    },
  );
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return takes[h % takes.length];
}

/**
 * The letters a stand-in's extra takes carry: "-b" is the second Flash take,
 * "-c" on are cut from a study sheet of variants on the same bust (Rob,
 * 2026-12-09: "like an artist trying out options").
 */
export const TAKE_LETTERS = ["b", "c", "d", "e", "f", "g", "h"] as const;
export type TakeLetter = (typeof TAKE_LETTERS)[number];

/**
 * Kinds that may lend each other a medallion, so no two people in one book
 * or one chapter need share a face (Rob, 2026-12-12). Used by the solver
 * (scripts/art/assign-stand-ins.ts) and by each chapter's scene (sceneTakes).
 */
export const STAND_IN_SIBLINGS: Record<string, string[]> = {
  king: ["king-old", "king-young"],
  "king-old": ["king", "king-young"],
  "king-young": ["king", "king-old", "young-man"],
  "king-foreign": ["babylonian", "king-philistine"],
  babylonian: ["king-foreign", "official", "pharaoh"],
  egyptian: ["pharaoh"],
  pharaoh: ["egyptian"],
  "king-herodian": ["king-foreign", "roman"],
  roman: ["official", "king-herodian"],
  official: ["babylonian", "elder"],
  soldier: ["commander"],
  commander: ["soldier"],
  priest: ["high-priest-old", "elder", "prophet"],
  "high-priest-old": ["priest", "elder"],
  prophet: ["elder", "priest"],
  elder: ["man-patriarchs", "prophet"],
  man: ["man-patriarchs", "farmer", "shepherds"],
  "man-patriarchs": ["man", "elder", "farmer"],
  "young-man": ["man"],
  woman: ["woman-young", "woman-patriarchs", "woman-old"],
  "woman-young": ["woman", "woman-patriarchs"],
  "woman-wealthy": ["woman-first-century", "woman"],
  queen: ["woman-wealthy", "woman-persian", "woman-egyptian"],
  greek: ["man-first-century", "disciple-old"],
  "disciple-young": ["man-first-century", "greek"],
  "disciple-old": ["man-first-century", "greek"],
  boy: ["boy-patriarchs", "boy-first-century"],
  crowd: ["group-israelite", "group-israelite-men", "group-israelite-women"],
  "group-israelite": ["crowd", "group-israelite-men", "group-patriarchs-men"],
  "group-israelite-men": [
    "group-israelite",
    "crowd",
    "group-patriarchs-men",
    "group-officials",
  ],
  "group-israelite-women": ["group-israelite", "crowd"],
  "crowd-first-century": [
    "group-first-century",
    "group-first-century-men",
    "group-first-century-women",
  ],
  "group-first-century": [
    "crowd-first-century",
    "group-first-century-men",
    "group-greco-roman",
  ],
  "group-first-century-men": [
    "group-first-century",
    "crowd-first-century",
    "group-greco-roman",
    "group-pharisees",
  ],
  "group-greco-roman": ["group-first-century", "group-first-century-men"],
  "group-pharisees": ["sanhedrin", "group-first-century-men", "group-priests"],
  sanhedrin: ["group-pharisees", "group-priests"],
  "group-priests": ["group-prophets", "sanhedrin"],
  "group-prophets": ["group-priests"],
  "group-foreign-men": [
    "group-sea-peoples",
    "group-canaanite",
    "group-mesopotamian",
  ],
  "group-sea-peoples": ["group-foreign-men", "group-canaanite"],
  "group-canaanite": ["group-foreign-men", "group-sea-peoples"],
  "group-egyptian": ["group-foreign-men", "group-court-men"],
  "group-mesopotamian": ["group-court-men", "group-foreign-men"],
  "group-court-men": ["group-officials", "group-mesopotamian"],
  "group-officials": ["group-court-men", "group-israelite-men"],
  "group-roman-soldiers": ["soldier-roman"],
  "soldier-roman": ["group-roman-soldiers", "roman"],
  "man-first-century": ["disciple-old", "greek", "pharisee"],
  "woman-first-century": ["woman-wealthy", "prophetess"],
  farmer: ["man", "man-patriarchs", "shepherds"],
  "desert-chief": ["king-foreign", "group-desert"],
  "group-patriarchs-men": ["group-israelite-men", "shepherds"],
  "woman-patriarchs": ["woman", "woman-old"],
  "woman-old": ["woman", "woman-patriarchs"],
  "group-nations": ["group-foreign-men", "crowd"],
  "city-woman": ["woman-young", "woman"],
  "artifact-scroll": ["artifact"],
  artifact: ["artifact-scroll"],
};

/** A stand-in face's kind: "placeholder-king-young-b" is "king-young". */
export const standInKindOf = (face: string) =>
  face.replace(/^placeholder-/, "").replace(/-[b-h]$/, "");

/**
 * The faces a stand-in may change to when someone else in the same scene
 * already wears it: the other takes of its kind, then its siblings' takes.
 */
export function sceneTakes(face: string): string[] {
  const ok = (id: string) => {
    const p = portraits.get(id);
    return !!p && (p.review === "approved" || SHOW_DRAFTS);
  };
  const takesOf = (kind: string) =>
    [
      `placeholder-${kind}`,
      ...TAKE_LETTERS.map((l) => `placeholder-${kind}-${l}`),
    ].filter(ok);
  const kind = standInKindOf(face);
  return [
    ...takesOf(kind),
    ...(STAND_IN_SIBLINGS[kind] ?? []).flatMap(takesOf),
  ].filter((f) => f !== face);
}

/** The sections of the generated art page a portrait can sit in. */
export type PortraitShelf =
  | "portraits"
  | "pro-stand-ins"
  | "people"
  | "named-sketches"
  | "likenesses"
  | "stages"
  | "speaking"
  | "place"
  | "theme"
  | "canon"
  | "hub";

/**
 * Which section of the generated art page shows a portrait, or undefined if
 * none does: validate fails on that, so the page keeps up with the art (Rob,
 * 2026-12-09).
 */
export function portraitShelf(p: PortraitAsset): PortraitShelf | undefined {
  if (p.model === "pro") return p.placeholder ? "pro-stand-ins" : "portraits";
  if (p.model !== "flash") return undefined;
  if (p.pose) return "speaking";
  if (p.id.startsWith("stage-")) return "stages";
  if (p.likeness) return "likenesses";
  if (p.id.startsWith("sketch-")) return "named-sketches";
  if (!p.placeholder) return undefined;
  const kind = /^placeholder-(place|theme|canon|hub)-/.exec(p.id)?.[1];
  return (kind as PortraitShelf | undefined) ?? "people";
}

/**
 * The life-stage portrait for an entity at a verse (Moses the prince in
 * Exodus 2, Jesus at twelve in Luke 2:41-52), or undefined where its own
 * portrait stands. Entity is "person:moses".
 */
export function stagePortrait(
  entity: string,
  book: string,
  chapter: number,
  verse = 1,
): string | undefined {
  const at = chapter * 1000 + verse;
  for (const p of portraits.values())
    if (
      p.entity === entity &&
      p.stages?.some(
        (s) =>
          s.book === book &&
          at >= s.from[0] * 1000 + s.from[1] &&
          at <= s.to[0] * 1000 + s.to[1],
      )
    )
      return p.review === "approved" || SHOW_DRAFTS ? p.id : undefined;
  return undefined;
}

/** A journey era's setting, for a place with no portrait of its own. */
export const ERA_PLACE: Record<string, PlaceholderKind> = {
  creation: "place-patriarchs",
  patriarchs: "place-patriarchs",
  exodus: "place-israel",
  "conquest-judges": "place-israel",
  kingdom: "place-israel",
  exile: "place-exile",
  return: "place-exile",
  jesus: "place-roman",
  "early-church": "place-roman",
};

const EXILE_BOOKS = new Set(["Ezra", "Neh", "Esth", "Dan", "Ezek"]);
const NT_BOOKS = new Set(
  "Matt Mark Luke John Acts Rom 1Cor 2Cor Gal Eph Phil Col 1Thess 2Thess 1Tim 2Tim Titus Phlm Heb Jas 1Pet 2Pet 1John 2John 3John Jude Rev".split(
    " ",
  ),
);

/**
 * Peoples of the name index by the look of their dress (Rob, 2026-12-08: a
 * group sketch so a people reads as a people). Anyone not listed is an
 * Israelite tribe or clan, the most common kind.
 */
const GROUPS: Array<[PlaceholderKind, string]> = [
  [
    "group-canaanite",
    "amorites arkites arvadites avvim emim girgashite hamathites hivites jebusites kadmonites kenizzites perizzites rephaim sinites zemarites zuzim nephilim archites",
  ],
  ["group-egyptian", "anamim lehabim ludim naphtuhim pathrusim sukkiim"],
  ["group-mesopotamian", "dehavite goiim parthians scythians"],
  [
    "group-sea-peoples",
    "caphtorim casluhim cherethite pelethites kittim dodanim",
  ],
  [
    "group-desert",
    "asshurim letushim leummim buzites kenite naamathites shuhites meunites meunim horonites edom-people girzites shimeathite sucathite tirathite",
  ],
  ["group-first-century", "herodian pharisee sadducee zealot freedmen"],
  ["group-greco-roman", "epicurean stoic nicolaitans"],
];
const GROUP_OF = new Map(
  GROUPS.flatMap(([kind, ids]) => ids.split(" ").map((id) => [id, kind])),
);
const groupStandIn = (id: string): PlaceholderKind =>
  GROUP_OF.get(id) ?? "group-israelite";

/**
 * What a person of the name index did, when its one line says so of them
 * (Rob, 2026-12-09: sketches for callings, for variety): "Priest who…",
 * "A Gadite warrior…", "King of Gezer…". A line about a relative ("Father
 * of Shaphan the scribe") names someone else's calling, so it counts only
 * in the first few words and never after a family word.
 */
const CALLINGS: Array<[string, RegExp]> = [
  ["angel", /^(arch)?angels?$/],
  ["priest", /^(high-?)?priests?$|^levites?$/],
  ["king", /^kings?$/],
  ["queen", /^queens?$/],
  ["prophet", /^prophets?$/],
  ["soldier", /^(soldiers?|warriors?|commanders?|captains?|centurions?)$/],
  [
    "official",
    /^(officials?|governors?|stewards?|scribes?|secretary|recorder|eunuch|chamberlain)$/,
  ],
];
const KIN =
  /^(father|mother|son|sons|daughter|wife|husband|brother|sister|descendant|ancestor|grandson|grandfather|member|one|family|clan|tribe|nephew|uncle|servant|fellow)$/;
export function calling(brief: string): string | undefined {
  const words = brief
    .toLowerCase()
    .replace(/[^a-z\s-]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 4);
  for (const w of words) {
    if (KIN.test(w)) return undefined;
    const hit = CALLINGS.find(([, re]) => re.test(w));
    if (hit) return hit[0];
  }
  return undefined;
}

/** Spirits and gods of the name index (kind "being"). */
const ADVERSARIES = new Set(["satan", "lucifer", "abaddon", "legion"]);
const GRECO_ROMAN_GODS = new Set(["artemis", "hermes", "zeus"]);
function beingStandIn(id: string): PlaceholderKind {
  if (id === "gabriel" || id === "michael") return "angel";
  if (ADVERSARIES.has(id)) return "adversary";
  if (GRECO_ROMAN_GODS.has(id)) return "idol-greco-roman";
  // the LORD is never pictured but by a hand; the bronze serpent is a thing
  // the LORD, and Azazel (a name the scapegoat goes to, not a figure)
  if (id === "lord" || id === "azazel") return "concept";
  if (id === "nehushtan") return "artifact";
  return "idol-canaanite";
}

/**
 * A stand-in for a speaker the tagged speech names only by a label ("the
 * crowd", "the chief priests and elders", "an angel of the Lord", "the
 * serpent"): Rob, 2026-12-09, groups that speak and crowds get a medallion.
 * By the label's words and the book's era; undefined for God, Scripture,
 * the Holy Spirit and labels too loose to picture ("you, Israel").
 */
export function speakerStandInKind(
  label: string,
  book: string,
): PlaceholderKind | undefined {
  const nt = NT_BOOKS.has(book);
  const first = book === "Gen";
  // God and the Holy Spirit have no figure: they show God's mark, the hand
  // from the cloud (speech-tags.ts GOD_LABEL, components/myrtle/god-mark.tsx)
  if (GOD_LABEL.test(label)) return undefined;
  // a chosen stand-in for this label (speaker-stand-ins.ts)
  const pick = LABEL_STAND_INS[label];
  if (pick) {
    const kind = typeof pick === "string" ? pick : nt ? pick.nt : pick.ot;
    if (kind) return kind;
  }
  const l = label.toLowerCase();
  const has = (re: RegExp) => re.test(l);
  if (has(/seraph|cherub|living creature/)) return "heavenly-creature";
  if (
    has(
      /\bangels?\b|man clothed in linen|man with the measuring|holy one|watcher|commander of the lord/,
    )
  )
    return "angel";
  if (has(/\bdevil\b|\bsatan\b/)) return "adversary";
  if (has(/unclean (spirit|demon)|evil spirit|\bdemons?\b|demon-possessed/))
    return "unclean-spirit";
  if (has(/\bserpent\b/)) return "serpent";
  if (has(/donkey/)) return "donkey";
  if (has(/^(a |the )?voice\b/)) return "voice";
  if (has(/^wisdom$|^you, to wisdom/)) return "wisdom";
  if (
    has(
      /^(the )?(daughter (of )?)?(zion|jerusalem|babylon|my people|the city)$|^zion,/,
    )
  )
    return "city-woman";
  if (has(/shepherds?\b/)) return "shepherds";
  if (has(/\b(beggar|blind|lame|lepers?|paralyzed|crippled)\b/))
    return nt ? "beggar" : "man";
  if (has(/chief priests|council|sanhedrin|elders of the jews|jewish elders/))
    return "sanhedrin";
  if (has(/\belders\b/)) return nt ? "sanhedrin" : "elders";
  if (has(/high priest/)) return nt ? "priest-first-century" : "priest";
  if (has(/\b(priests|levites)\b/))
    return nt ? "priest-first-century" : "priest";
  if (has(/\b(crowds?|multitude|the people|all the people|men of the city)\b/))
    return nt ? "crowd-first-century" : "crowd";
  if (has(/\b(israelites|israel|judah|people of)\b/))
    return nt ? "crowd-first-century" : "crowd";
  if (has(/philistines/)) return "group-sea-peoples";
  if (has(/egyptians/)) return "group-egyptian";
  if (has(/chaldeans|babylonians|assyrians/)) return "group-mesopotamian";
  if (
    has(/\b(disciples|apostles|pharisees|sadducees|jews|believers|brothers)\b/)
  )
    return nt ? "group-first-century" : "group-israelite";
  if (has(/centurion|soldiers?\b/)) return nt ? "soldier-roman" : "soldier";
  if (has(/\bqueen\b/)) return "queen";
  if (has(/\bking\b/)) return "king";
  if (has(/prophets?\b|man of god|diviners/)) return "prophet";
  if (has(/commander|captain|warriors?\b/)) return "soldier";
  if (has(/official|governor|steward|scribe|clerk|eunuch/)) return "official";
  const woman = has(
    /\b(woman|women|daughters?|mother|wife|widow|girl|maid|bride|medium)\b/,
  );
  if (woman)
    return nt ? "woman-first-century" : first ? "woman-patriarchs" : "woman";
  if (
    has(/\b(men|servants|sailors|spies|sons|mourners|tribal heads|survivors)\b/)
  )
    return nt ? "group-first-century" : "group-israelite";
  if (
    has(
      /\b(man|father|son|servant|master|landowner|owner|keeper|watchman|bridegroom|teacher|messenger|amalekite|person|expert|horseman|survivor|someone|anyone)\b/,
    )
  )
    return nt ? "man-first-century" : first ? "man-patriarchs" : "man";
  return undefined;
}

/**
 * The portrait a speaker named only by a label wears: their own sketch
 * ("Abraham", "Paul"), else the take chosen for them (LABEL_TAKES), else the
 * stand-in for their kind; undefined for God.
 */
export function speakerPortrait(label: string, book: string) {
  const take = LABEL_TAKES[label];
  return (
    namedSketch(LABEL_SKETCHES[label]) ??
    namedSketch(
      typeof take === "object"
        ? NT_BOOKS.has(book)
          ? take.nt
          : take.ot
        : take,
    ) ??
    standIn(speakerStandInKind(label, book))
  );
}

/**
 * The portrait a name from the Bible's name index wears (one with no page of
 * ours linked): a sketch of their own where there is one, else the take
 * chosen for them (NAME_TAKES), else the stand-in for their kind, seeded by
 * their id so they keep the same take.
 */
export function namePortrait(e: Parameters<typeof nameStandInKind>[0]) {
  return (
    namedSketch(NAME_SKETCHES[e.id ?? ""]) ??
    namedSketch(NAME_TAKES[e.id ?? ""]) ??
    standIn(nameStandInKind(e), e.id)
  );
}

/**
 * The stand-in kind for a name from the Bible's name index (one Myrtle has
 * not written up). People: an Egyptian, Babylonian or Persian, or Roman man
 * by the index's nation or description; otherwise a man or woman of the
 * patriarchs' time, the first century, or (between) the plain Israelite set.
 * Places: the setting of the book that first names them. Anything else: a
 * concept.
 */
export function nameStandInKind(e: {
  id?: string;
  kind: string;
  gender?: "male" | "female";
  first?: string;
  tribe?: string;
  about?: string;
  brief?: string;
}): PlaceholderKind {
  const chosen = e.id ? NAME_STAND_INS[e.id] : undefined;
  if (chosen) return chosen;
  if (e.kind === "being") return beingStandIn(e.id ?? "");
  if (e.kind === "person") {
    const woman = e.gender === "female";
    const tribe = e.tribe ?? "";
    const about = e.about ?? "";
    const nt = /New Testament/.test(about);
    const job = calling(e.brief ?? "");
    if (job === "angel") return "angel";
    if (woman && job === "queen") return "queen";
    if (!woman) {
      if (job === "soldier" && (nt || /\bcenturion\b/i.test(e.brief ?? "")))
        return "soldier-roman";
      if (tribe === "Egypt") return "egyptian";
      if (/^(Mesopotamia|Persian?|Assyria)$/.test(tribe)) return "babylonian";
      if (tribe === "Italy" || /\bRoman\b/.test(e.brief ?? "")) return "roman";
      // a Levite of the first century (Barnabas) served no altar
      if (job === "priest" && !(nt && /levite/i.test(e.brief ?? "")))
        return nt ? "priest-first-century" : "priest";
      if (job === "king" || job === "soldier" || job === "official") return job;
      if (job === "prophet") return "prophet";
    }
    if (/New Testament/.test(about))
      return woman ? "woman-first-century" : "man-first-century";
    if (/Patriarchs/.test(about) || tribe === "Early Patriarch")
      return woman ? "woman-patriarchs" : "man-patriarchs";
    return woman ? "woman" : "man";
  }
  if (e.kind === "group") return groupStandIn(e.id ?? "");
  if (e.kind !== "place") return "concept";
  const book = (e.first ?? "").split(/[.\s]/)[0];
  if (NT_BOOKS.has(book)) return "place-roman";
  if (EXILE_BOOKS.has(book)) return "place-exile";
  if (book === "Gen") return "place-patriarchs";
  return "place-israel";
}

const TERM_KIND: Record<string, PlaceholderKind> = {
  money: "artifact-coins",
  weight: "artifact-coins",
  length: "artifact-measure",
  volume: "artifact-measure",
  time: "concept",
  role: "man",
  custom: "artifact-harvest",
  word: "concept",
};

/** The stand-in kind for a Then & Now term: its own choice, else by its kind. */
export const termStandInKind = (t: {
  kind: string;
  placeholder?: PlaceholderKind;
}): PlaceholderKind => t.placeholder ?? TERM_KIND[t.kind] ?? "concept";
