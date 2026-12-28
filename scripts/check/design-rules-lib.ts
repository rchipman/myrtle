/**
 * The design rules a machine can see in the source (design-checks-strict).
 * Each rule names its line in docs/design-system/RULES.md, which marks it
 * held by check. Pure functions, so design-rules.test.ts can plant a break
 * in each; scripts/check/design-rules.ts walks src and keeps the baseline.
 */

export type Finding = { rule: RuleId; line: number; text: string };

export const RULES = {
  "raw-colour": {
    rule: "Colours come from the tokens only; no raw hex, rgb() or palette classes outside the token files.",
    section: "Colour and type",
  },
  "raw-font-size": {
    rule: "Type only from the scale: no px or rem font sizes outside the token files.",
    section: "Colour and type",
  },
  "raw-radius": {
    rule: "Radii from the tokens (rounded-sm/md/lg/pill/full), never a px or rem radius.",
    section: "Colour and type",
  },
  "raw-spacing": {
    rule: "Spacing from the scale: no px or rem padding, margin or gap.",
    section: "Colour and type",
  },
  "title-tooltip": {
    rule: "Tooltips are the shared data-tip one; never a title attribute.",
    section: "Buttons and controls",
  },
  "lone-outlined-button": {
    rule: "A lone or leading action is the filled pill; the outlined pill only beside a filled one.",
    section: "Buttons and controls",
  },
  "card-in-slide": {
    rule: "Never a card within a card: a focus slide is the card, so its content sits on it, divided by space or a hairline, never in a panel of its own.",
    section: "Layout and spacing",
  },
  "portrait-no-ring": {
    rule: "Portrait medallions always wear the ring, never the fade.",
    section: "Art and portraits",
  },
} as const;
export type RuleId = keyof typeof RULES;

/** Files whose content is laid on a focus slide (a Path step): no panels in them. */
const SLIDE_FILES = [
  "src/app/(focus)/path/[session]/page.tsx",
  "src/components/path/session-parts.tsx",
  "src/components/path/session-steps.tsx",
];
const PANEL_RECIPE =
  /\b(?:CARD|CARD_LINK|PANEL_RAISED|PANEL_INSET|PANEL_FLOATING)\b/;

/** Files that define the tokens: raw values are their job. */
export const TOKEN_FILES = [
  "src/styles/design-tokens.css",
  "src/styles/tokens.css",
];
/** CSS files whose custom-property lines (--x: value) are token definitions. */
const TOKEN_HOMES = [/^src\/styles\//, /^src\/app\/globals\.css$/];

/**
 * Blank out comments, keeping strings, line breaks and columns, so a rule
 * never fires on a comment and line numbers still match. CSS has only block
 * comments (`//` is part of url(https://...)).
 */
export function stripComments(src: string, css = false): string {
  const out = src.split("");
  const blank = (from: number, to: number) => {
    for (let k = from; k < to; k++) if (out[k] !== "\n") out[k] = " ";
  };
  // stack of open contexts: a quote char, "`", or "{" inside a template
  const stack: string[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    const top = stack[stack.length - 1];
    if (top === '"' || top === "'") {
      if (c === "\\") i += 2;
      else {
        if (c === top || c === "\n") stack.pop();
        i++;
      }
      continue;
    }
    if (top === "`") {
      if (c === "\\") i += 2;
      else if (c === "`") {
        stack.pop();
        i++;
      } else if (c === "$" && src[i + 1] === "{") {
        stack.push("{");
        i += 2;
      } else i++;
      continue;
    }
    // code (top level, or inside a template's ${ })
    if (c === "/" && src[i + 1] === "*") {
      const end = src.indexOf("*/", i + 2);
      const stop = end < 0 ? src.length : end + 2;
      blank(i, stop);
      i = stop;
      continue;
    }
    if (!css && c === "/" && src[i + 1] === "/") {
      const end = src.indexOf("\n", i);
      const stop = end < 0 ? src.length : end;
      blank(i, stop);
      i = stop;
      continue;
    }
    if (!css && (c === '"' || c === "'" || c === "`")) stack.push(c);
    else if (!css && top === "{" && c === "{") stack.push("{");
    else if (!css && top === "{" && c === "}") stack.pop();
    i++;
  }
  return out.join("");
}

const HEX =
  /(?<![&\w#/])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![\w-])/;
/** rgb(), hsl() and friends with literal numbers; rgb(var(--x) / .5) is a token. */
const COLOUR_FN = /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(\s*(?!var\()/;
const PALETTE =
  /\b(?:bg|text|border|ring|fill|stroke|from|via|to|outline|decoration|divide|accent|caret|shadow)-(?:white|black|(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3})\b/;

const LEN = String.raw`-?\d*\.?\d+(?:px|rem|em)`;
const FONT_SIZE = [
  new RegExp(String.raw`\btext-\[${LEN}\]`),
  new RegExp(String.raw`font-size\s*:\s*${LEN}`),
  /\bfontSize\s*:\s*["'`]?\d/,
];
const RADIUS = [
  new RegExp(String.raw`\brounded(?:-[a-z]{1,2})?-\[${LEN}`),
  new RegExp(String.raw`border(?:-[a-z]+)*-radius\s*:\s*(?!0\b)${LEN}`),
  /\bborder\w*Radius\s*:\s*["'`]?[1-9]/,
];
const SPACING = [
  new RegExp(
    String.raw`(?<![\w-])-?(?:p|px|py|pt|pr|pb|pl|ps|pe|m|mx|my|mt|mr|mb|ml|ms|me|gap|gap-x|gap-y|space-x|space-y)-\[${LEN}`,
  ),
  new RegExp(
    String.raw`(?<![\w-])(?:padding|margin|gap|row-gap|column-gap)(?:-[a-z]+)*\s*:\s*[^;{}]*?(?<![\w.])[1-9]\d*\.?\d*(?:px|rem)`,
  ),
  /\b(?:padding|margin|gap)(?:Top|Right|Bottom|Left|Inline|Block)?\s*:\s*["'`]?[1-9]/,
];

/** Elements and components that pass title through to the DOM. */
const TITLE_PASSTHROUGH = new Set(["Link", "Button", "ButtonLink", "Image"]);
/** title is not a tooltip here: an iframe's title is its accessible name. */
const TITLE_OK = new Set(["iframe", "svg", "title"]);

/** The attribute text of the tag opening at `start` (the `<`), to its `>`. */
function tagAt(src: string, start: number): { attrs: string; end: number } {
  let depth = 0;
  let quote = "";
  let attrs = "";
  for (let i = start + 1; i < src.length; i++) {
    const c = src[i];
    if (quote) {
      if (c === quote) quote = "";
      if (depth === 0) attrs += c;
      continue;
    }
    if (c === "{") depth++;
    else if (c === "}") depth--;
    else if ((c === '"' || c === "'") && depth === 0) quote = c;
    else if (c === ">" && depth === 0) return { attrs, end: i };
    if (depth === 0 || (depth === 1 && c === "{")) attrs += c;
  }
  return { attrs, end: src.length };
}

const lineOf = (src: string, at: number) => src.slice(0, at).split("\n").length;

/** Every place a rule breaks in one file. `path` is relative to the repo. */
export function scan(path: string, raw: string): Finding[] {
  if (TOKEN_FILES.includes(path)) return [];
  const css = path.endsWith(".css");
  const src = stripComments(raw, css);
  const lines = src.split("\n");
  const found: Finding[] = [];
  const add = (rule: RuleId, line: number, text: string) =>
    found.push({ rule, line, text: text.trim().slice(0, 120) });
  const tokenHome = css && TOKEN_HOMES.some((r) => r.test(path));

  // CSS: the property each line's value belongs to (values run over lines)
  let prop = "";
  lines.forEach((l, i) => {
    if (css) {
      const start = l.match(/^\s*(-{0,2}[\w-]+)\s*:(?![^{]*\{)/);
      if (start) prop = start[1];
      else if (/[{}]/.test(l)) prop = "";
    }
    const was = prop;
    if (css && /[;{}]\s*$/.test(l)) prop = "";
    // a custom property defined in a token home is a token
    if (tokenHome && was.startsWith("--")) return;
    // a mask is alpha only: its black is not a colour
    const mask = /mask/.test(was) || /mask/i.test(l);
    if (!mask && (HEX.test(l) || COLOUR_FN.test(l) || PALETTE.test(l)))
      add("raw-colour", i + 1, l);
    if (FONT_SIZE.some((r) => r.test(l))) add("raw-font-size", i + 1, l);
    if (RADIUS.some((r) => r.test(l))) add("raw-radius", i + 1, l);
    if (SPACING.some((r) => r.test(l))) add("raw-spacing", i + 1, l);
  });
  if (css) return found;

  // a panel recipe inside a focus slide's content
  if (SLIDE_FILES.includes(path))
    lines.forEach((l, i) => {
      if (PANEL_RECIPE.test(l)) add("card-in-slide", i + 1, l);
    });

  // title= on a DOM element (or a component that passes it to one)
  for (const m of src.matchAll(/<([A-Za-z][\w.-]*)(?=[\s/>])/g)) {
    const tag = m[1];
    const dom = /^[a-z]/.test(tag) && !TITLE_OK.has(tag);
    if (!dom && !TITLE_PASSTHROUGH.has(tag)) continue;
    const { attrs } = tagAt(src, m.index);
    if (/(?<![\w-])title=/.test(attrs))
      add("title-tooltip", lineOf(src, m.index), `<${tag} title=...>`);
  }
  for (const m of src.matchAll(/setAttribute\(\s*["']title["']/g))
    add("title-tooltip", lineOf(src, m.index), m[0]);

  // a Portrait without its ring
  for (const m of src.matchAll(/<Portrait(?=[\s/>])/g)) {
    const { end } = tagAt(src, m.index);
    const tag = src.slice(m.index, end);
    if (/\bring=\{false\}/.test(tag) && !/\baccentRing\b/.test(tag))
      add("portrait-no-ring", lineOf(src, m.index), "<Portrait ring={false}>");
  }

  // an outlined (secondary) pill with no filled one among its siblings
  const SECONDARY = /variant="secondary"|buttonClass\(\s*["']secondary["']/;
  // a module constant holding the outlined recipe: judge it where it's used
  const consts = [
    ...src.matchAll(
      /^const ([A-Z_][A-Z0-9_]*)\s*=\s*buttonClass\(\s*["']secondary["']/gm,
    ),
  ].map((m) => m[1]);
  const uses = consts.length
    ? new RegExp(String.raw`[{(,]\s*(?:${consts.join("|")})\b`)
    : null;
  lines.forEach((l, i) => {
    if (/^const /.test(l)) return;
    if (!SECONDARY.test(l) && !uses?.test(l)) return;
    if (lone(lines, i))
      add(
        "lone-outlined-button",
        i + 1,
        "outlined pill with no filled one beside it",
      );
  });
  return found;
}

const indent = (l: string) => l.match(/^\s*/)![0].length;

/**
 * Whether the outlined pill on line `i` stands alone. Its siblings are the
 * lines inside its parent element (prettier-formatted JSX: the nearest line
 * above that opens a tag at a shallower indent, down to the line that closes
 * it), skipping `{cond && (` wrappers. A pill at the root of a component's
 * return can't be judged from here (it depends on where it's placed): false.
 */
function lone(lines: string[], i: number): boolean {
  let own = i;
  while (own > 0 && !/^\s*<[A-Za-z]/.test(lines[own])) own--;
  const level = indent(lines[own]);
  let from = own - 1;
  // indents of tags already closed above the pill: siblings, not its parent
  const closed: number[] = [];
  for (; from >= 0; from--) {
    const l = lines[from];
    if (!l.trim() || indent(l) >= level) continue;
    if (/^\s*<\//.test(l)) {
      closed.push(indent(l));
      continue;
    }
    if (/^\s*<[A-Za-z>]/.test(l) && closed.at(-1) === indent(l)) {
      closed.pop();
      continue;
    }
    // the parent element: a tag that opens here and doesn't close on this line
    if (/^\s*<[A-Za-z>]/.test(l) && !/<\/|\/>\s*$/.test(l)) break;
    if (/(?:return|=>)\s*\(\s*$/.test(l)) return false; // component root
  }
  if (from < 0) return false;
  if (/^\s*<>\s*$/.test(lines[from])) {
    let p = from - 1;
    while (p >= 0 && !lines[p].trim()) p--;
    if (p >= 0 && /(?:return|=>)\s*\(\s*$/.test(lines[p])) return false;
  }
  const parent = indent(lines[from]);
  let to = own + 1;
  while (
    to < lines.length &&
    !(lines[to].trim() && indent(lines[to]) <= parent)
  )
    to++;
  return !hasPrimary(lines.slice(from + 1, to).join("\n"));
}

/** A filled pill in this stretch of JSX. */
function hasPrimary(region: string): boolean {
  if (/variant="primary"|buttonClass\(\s*(?:\)|["']primary["'])/.test(region))
    return true;
  if (/variant=\{/.test(region)) return true; // chosen at runtime: can't tell
  if (/\bbg-ink\b[^"]*\btext-on-ink\b/.test(region)) return true;
  for (const m of region.matchAll(/<(Button|ButtonLink)(?=[\s/>])/g)) {
    const { attrs } = tagAt(region, m.index);
    if (!/\bvariant=/.test(attrs)) return true; // primary is the default
  }
  return false;
}
