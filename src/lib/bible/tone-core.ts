/**
 * A verse's tone, by a word list (Rob, 2026-12-12: "count positive/affirming,
 * neutral/informative, or negative/punitive"). This is a heuristic, not a
 * reading: it counts warm words against hard ones and says which side wins.
 * The list is our own, tuned to the BSB's wording. Words that cut both ways
 * are left out on purpose: fear (the fear of the LORD), holy, fire, blood,
 * offering, judge, power, mighty.
 *
 * A "not", "no", "never", "nor" or "neither" just before a cue word turns it
 * around: "do not be afraid" reads warm, "there is no peace" reads hard.
 */

const forms = (list: string) =>
  list
    .trim()
    .split(/\s+/)
    .flatMap((w) =>
      w.endsWith("*")
        ? (() => {
            const b = w.slice(0, -1);
            const stem = b.endsWith("e") ? b.slice(0, -1) : b;
            return [b, `${b}s`, `${b}es`, `${stem}ed`, `${stem}ing`, `${b}d`];
          })()
        : [w],
    );

/** Affirming: love, mercy, joy, peace, help, healing, praise, hope. */
export const WARM = new Set(
  forms(`
    love* loving lovingkindness beloved lover
    mercy mercies merciful compassion compassionate kind kindness gracious grace
    peace peaceful joy joyful joyfully rejoice* glad gladly gladness delight*
    delightful bless* blessing blessings blessed good goodness faithful
    faithfulness hope* comfort* save* salvation savior saviour redeem*
    redeemer redemption deliver* deliverance deliverer rescue* heal* healing
    praise* thanks thank* thanksgiving glorify glorified glorious forgive
    forgives forgave forgiven forgiveness forgiving pardon* refuge shelter
    restore* restoration help* helper trust* abundant abundantly abound*
    fruitful prosper* prosperity beautiful precious wonderful wonders
    exalt* sing* sang song songs hallelujah righteousness upright
    gentle gentleness patient patience kindhearted generous generously
    reward* inheritance satisfied favor favour friend friends
    eternal everlasting life alive abide* sweet pleasant pleasing
    worship* honor* honour* blameless pure safe safely secure strong
    strengthen* rich riches wisdom wise understanding light
  `),
);

/** Negative or punitive: wrath, destruction, death, sin, grief, war. */
export const HARD = new Set(
  forms(`
    wrath anger angry angered fury furious rage indignation vengeance avenge*
    destroy* destroyed destruction ruin* perish* curse* cursed punish*
    punishment kill* killed slay* slew slain murder* murderer
    sword swords death dead die* died dying plague* pestilence famine
    disaster disasters calamity calamities evil evils wicked wickedness
    sin sins sinned sinner sinners sinful iniquity iniquities transgression
    transgressions abomination abominations detestable desolate desolation
    devastate* devastation waste wasted wail* weep* wept mourn* grief grieve*
    sorrow sorrows terror terrors dread enemy enemies foe foes war wars
    captive captives captivity exile exiled shame shameful ashamed disgrace*
    rebel* rebellion rebellious unfaithful unfaithfulness adultery
    adulterous prostitute prostitution idol idols idolatry devour* consume*
    consumed scatter* scattered tear torn oppress* oppression oppressor
    violence violent guilt guilty condemn* condemnation hell darkness lament*
    woe misery miserable trouble* distress affliction afflict* torment*
    despise* despised reject* rejected forsake forsaken forsook abandon*
    strike struck smite smote wound* wounded blind lame barren bitter
    bitterness corrupt* corruption cruel deceit deceitful lies liar liars
    fallen trample* crush* broken burned burning afraid
  `),
);

const NOT = new Set(["not", "no", "never", "nor", "neither", "cannot"]);
const WORD = /[A-Za-z]+(?:['’][A-Za-z]+)*/g;

export type Tone = -1 | 0 | 1;

/** The verse's warm and hard words, with any "not" before them turning them. */
export function toneScore(text: string): { warm: number; hard: number } {
  const ws = (text.match(WORD) ?? []).map((w) => w.toLowerCase());
  let warm = 0;
  let hard = 0;
  ws.forEach((w, i) => {
    const sign = WARM.has(w) ? 1 : HARD.has(w) ? -1 : 0;
    if (!sign) return;
    const turned = NOT.has(ws[i - 1] ?? "") || NOT.has(ws[i - 2] ?? "");
    if (sign * (turned ? -1 : 1) > 0) warm++;
    else hard++;
  });
  return { warm, hard };
}

export function verseTone(text: string): Tone {
  const { warm, hard } = toneScore(text);
  return warm > hard ? 1 : hard > warm ? -1 : 0;
}

/** Syllables in a word, by vowel groups (the usual rough count). */
export function syllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (w.length <= 3) return 1;
  const trimmed = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "");
  const groups = trimmed.replace(/^y/, "").match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups?.length ?? 1);
}

/** Flesch–Kincaid grade level from words, sentences and syllables. */
export const readingGrade = (
  words: number,
  sentences: number,
  syl: number,
): number =>
  words && sentences
    ? 0.39 * (words / sentences) + 11.8 * (syl / words) - 15.59
    : 0;

/**
 * What a verse does, by its wording (Rob, 2026-12-13): commands, promises,
 * warnings, blessings, woes and prophecy. A verse can do several. A future
 * "I will" or "shall be" is a promise when the verse leans warm and a warning
 * when it leans hard, by the tone list above.
 */
export const ACTS = [
  "command",
  "promise",
  "warning",
  "blessing",
  "woe",
  "prophecy",
] as const;
export type Act = (typeof ACTS)[number];

const COMMAND =
  /\b(?:you shall|you must|you are to|you are not to|do not|must not|shall not|you shall not)\b|(?:^|[.!?:;“‘]\s*)(?:go|come|take|keep|remember|observe|listen|hear|obey|bring|make|give|turn|seek|repent|follow|arise|stand|tell|speak|write|wash|trust|praise|sing|walk|watch|pray|honor|love|fear|return|consecrate|guard|teach|rejoice|ask|believe)\b(?! (?:the|a|an|of)\b(?=[^,]*,))/i;
const FUTURE =
  /\b(?:i will|he will|god will|the lord will|you will be|shall be|will surely|i have promised|will be given|will never)\b/i;
const BLESSING =
  /\bblessed (?:is|are|be)\b|\bmay the lord\b|\bthe lord bless\b/i;
const WOE = /\bwoe\b|\bcursed (?:is|are|be)\b/i;
const PROPHECY =
  /\bthis is what the lord\b|\bdeclares the lord\b|\bsays the lord\b|\bthe word of the lord came\b|\bthe days are coming\b|\bin that day\b|\ban oracle\b|\bthe burden of\b|\bin the last days\b/i;

/** The acts a verse does, by its wording. */
export function verseActs(text: string): Act[] {
  const acts: Act[] = [];
  if (COMMAND.test(text)) acts.push("command");
  if (FUTURE.test(text)) {
    const { warm, hard } = toneScore(text);
    if (warm > hard) acts.push("promise");
    else if (hard > warm) acts.push("warning");
  }
  if (BLESSING.test(text)) acts.push("blessing");
  if (WOE.test(text)) acts.push("woe");
  if (PROPHECY.test(text)) acts.push("prophecy");
  return acts;
}
