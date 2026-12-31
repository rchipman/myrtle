/**
 * Records a narrated Path stop in the iOS Simulator's Safari, and says where
 * the word light was painted wrong (ios-sim-narration-check). Run it before a
 * narration change goes to Rob's phone:
 *
 *   npm run audio:iphone -- [stop] [--base http://127.0.0.1:3010]
 *       [--part 2] [--seconds 120] [--out <folder>] [--old-light] [--again]
 *
 * It opens the stop at a part, plays it, films the screen (simctl) and writes
 * recording.mp4, sheet.jpg (a picture every few seconds), one picture per
 * fault and report.json. Exit 1: the recording shows a fault. Exit 2: it
 * couldn't record. Nothing is heard on the Mac.
 *
 * --old-light draws the light as it was before word-light-drop-cap-stuck (a
 * bare CSS highlight, no fresh paint, system-look chips), to ask whether this
 * simulator shows the fault Rob saw on his iPhone.
 *
 * --again reads the last recording afresh, without the simulator.
 *
 * A simulator is a heavy run, so it takes the Mac's turn:
 *   node ~/Dev/studio/kit/heavy.mjs run myrtle simulator -- npm run audio:iphone
 */
import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import {
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createServer } from "node:net";
import { homedir } from "node:os";
import { join } from "node:path";
import { silent } from "../../e2e/silent";
import { Faults, settled, type Sample } from "./iphone-light";

const DEVICE = "Myrtle iPhone";
const TYPE = "com.apple.CoreSimulator.SimDeviceType.iPhone-17-Pro-Max";
const FPS = 10;

const argv = process.argv.slice(2);
const flag = (name: string, or: string) => {
  const at = argv.indexOf(`--${name}`);
  return at < 0 ? or : argv[at + 1];
};
const STOP = argv[0] && !argv[0].startsWith("--") ? argv[0] : "flood-and-tower";
const BASE = flag("base", "http://127.0.0.1:3010");
const PART = Number(flag("part", "2"));
const SECONDS = Number(flag("seconds", "120"));
const OLD = argv.includes("--old-light");
const DATA =
  process.env.MYRTLE_DATA ??
  join(homedir(), "Library/Application Support/myrtle");
const OUT = flag(
  "out",
  join(DATA, "listen", "iphone", `${STOP}${OLD ? "-old-light" : ""}`),
);

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const simctl = (...args: string[]) =>
  execFileSync("xcrun", ["simctl", ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });

/** Myrtle's own simulator, so no other product's is touched. */
function device(): { udid: string; booted: boolean } {
  const all = JSON.parse(simctl("list", "devices", "-j")).devices as Record<
    string,
    { name: string; udid: string; state: string; isAvailable: boolean }[]
  >;
  const mine = Object.values(all)
    .flat()
    .find((d) => d.name === DEVICE && d.isAvailable);
  return mine
    ? { udid: mine.udid, booted: mine.state === "Booted" }
    : { udid: simctl("create", DEVICE, TYPE).trim(), booted: false };
}

/** The Simulator app, which safaridriver opens on screen and leaves there. */
const app = () => {
  try {
    return execFileSync("pgrep", ["-x", "Simulator"], { encoding: "utf8" })
      .trim()
      .split("\n")
      .map(Number);
  } catch {
    return []; // pgrep exits 1 when there is none
  }
};

const freePort = () =>
  new Promise<number>((done) => {
    const s = createServer().listen(0, "127.0.0.1", () => {
      const { port } = s.address() as { port: number };
      s.close(() => done(port));
    });
  });

/** Just enough WebDriver for safaridriver. */
class Safari {
  private constructor(
    private at: string,
    private driver: ChildProcess,
  ) {}

  static async open(udid: string) {
    const port = await freePort();
    const driver = spawn("safaridriver", ["-p", String(port)], {
      stdio: "ignore",
    });
    const root = `http://127.0.0.1:${port}`;
    try {
      for (let i = 0; i < 40; i++) {
        if (
          await fetch(`${root}/status`).then(
            (r) => r.ok,
            () => false,
          )
        )
          break;
        await wait(250);
      }
      const { sessionId } = (await call(`${root}/session`, "POST", {
        capabilities: {
          alwaysMatch: {
            browserName: "safari",
            platformName: "iOS",
            "safari:useSimulator": true,
            "safari:deviceUDID": udid,
            // press() isn't a finger, so sound needs this to start
            "webkit:alwaysAllowAutoplay": true,
          },
        },
      })) as { sessionId: string };
      return new Safari(`${root}/session/${sessionId}`, driver);
    } catch (e) {
      driver.kill();
      throw e;
    }
  }

  go(url: string) {
    return call(`${this.at}/url`, "POST", { url });
  }
  run<T>(script: string): Promise<T> {
    return call(`${this.at}/execute/sync`, "POST", {
      script,
      args: [],
    }) as Promise<T>;
  }
  /**
   * Presses a button by the start of its label, once it is there. From inside
   * the page: on a busy Mac safaridriver's own tap lands as a long press,
   * which selects the text instead.
   */
  async press(label: string) {
    for (let i = 0; i < 40; i++) {
      const pressed = await this.run<boolean>(
        `const b = document.querySelector('button[aria-label^="${label}"]'); b?.click(); return !!b;`,
      );
      if (pressed) return;
      await wait(500);
    }
    throw new Error(`no "${label}" button on the page`);
  }
  async close() {
    await call(this.at, "DELETE").catch(() => {});
    this.driver.kill();
  }
}

async function call(url: string, method: string, body?: unknown) {
  const r = await fetch(url, {
    method,
    headers: { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(180_000),
  });
  const { value } = (await r.json()) as {
    value: { error?: string; message?: string } | unknown;
  };
  if (!r.ok) {
    const v = value as { error?: string; message?: string };
    throw new Error(`Safari: ${v.error}: ${v.message}`);
  }
  return value;
}

/** e2e/silent.ts's own script, for a page Playwright doesn't drive. */
async function silence() {
  let script = "";
  await silent({
    addInitScript: async (f: () => void) => {
      script = `(${f})();`;
    },
  } as unknown as Parameters<typeof silent>[0]);
  return script;
}

/**
 * Runs in the page: follows the word light, every 50 ms. The narrator measures
 * each word's Range as it lights it, so that is where the words come from.
 */
function follow(old: boolean) {
  type Lit = { id: number; range: Range; chip: boolean };
  const w = window as unknown as { __light: unknown[] };
  w.__light = [];
  const rects = Range.prototype.getClientRects;
  const words: Lit[] = [];
  let now: Lit | undefined;
  let id = 0;
  Range.prototype.getClientRects = function () {
    const el = this.startContainer.parentElement;
    if (el?.closest("[data-said]") && now?.range !== this) {
      now = { id: ++id, range: this, chip: !!el.closest("button") };
      words.push(now);
      if (words.length > 24) words.shift();
    }
    return rects.call(this);
  };
  // word-light.ts asks for every box of its name before it lights the next
  const all = Document.prototype.querySelectorAll;
  let drawn = false;
  Document.prototype.querySelectorAll = function (this: Document, sel: string) {
    if (sel === '[data-lit="follow-word"]') {
      drawn = false;
      queueMicrotask(() => {
        if (drawn) return;
        now = undefined;
        if (old) CSS.highlights.delete("follow-word");
      });
    }
    return all.call(this, sel);
  } as typeof all;
  const append = Element.prototype.append;
  Element.prototype.append = function (...nodes: (Node | string)[]) {
    const [box] = nodes;
    if (!(box instanceof HTMLElement) || box.dataset.lit !== "follow-word")
      return append.apply(this, nodes);
    drawn = true;
    if (!old) return append.apply(this, nodes);
    if (now) CSS.highlights.set("follow-word", new Highlight(now.range));
  };
  if (old) {
    const style = document.createElement("style");
    style.textContent =
      ".mention-chip, .then-now-chip { -webkit-appearance: button; appearance: auto }";
    document.head.appendChild(style);
  }
  const place = (l: Lit) => ({
    id: l.id,
    word: l.range.toString(),
    chip: l.chip,
    boxes: [...rects.call(l.range)]
      .filter((r) => r.width)
      .map((r) => ({ x: r.x, y: r.y, w: r.width, h: r.height })),
  });
  /** Whether the reader can see it: not under a bar, a sheet or a picture. */
  const inView = (l: Lit) => {
    const r = rects.call(l.range)[0];
    if (!r || !l.range.startContainer.isConnected) return false;
    const at = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    const el = l.range.startContainer.parentElement;
    return !!at && !!el && (el.contains(at) || at.contains(el));
  };
  setInterval(() => {
    w.__light.push({
      t: Date.now(),
      lit: now && inView(now) ? place(now) : undefined,
      left: words.filter((l) => l !== now && inView(l)).map(place),
    });
  }, 50);
}

/** A square of one colour on the page for a moment: where the recording's
 * clock and the page's meet, and where the page sits on the screen. Not the
 * whole page: Safari would carry the colour on under its own bars. */
const FLASH_MS = 600;
const FLASH_TOP = 200;
const FLASH_SIZE = 120;
const flash = `
  const s = document.createElement("div");
  s.style.cssText = "position:fixed;top:${FLASH_TOP}px;left:calc(50% - ${FLASH_SIZE / 2}px);width:${FLASH_SIZE}px;height:${FLASH_SIZE}px;background:#f0f;z-index:2147483647";
  document.documentElement.append(s);
  return new Promise((done) => requestAnimationFrame(() => {
    const t = Date.now();
    setTimeout(() => { s.remove(); done({ t, w: innerWidth }); }, ${FLASH_MS});
  }));`;

const magenta = (d: Uint8Array, i: number) =>
  d[i] > 200 && d[i + 1] < 90 && d[i + 2] > 200;

/** The recording's pictures, FPS a second, `width` wide. */
async function* frames(file: string, width: number, height: number) {
  const size = width * height * 3;
  const ff = spawn(
    "ffmpeg",
    // prettier-ignore
    ["-v", "error", "-i", file, "-vf", `fps=${FPS},scale=${width}:${height}`,
      "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
    { stdio: ["ignore", "pipe", "inherit"] },
  );
  const ended = new Promise((r) => ff.on("close", r));
  let rest: Buffer = Buffer.alloc(0);
  let n = 0;
  for await (const chunk of ff.stdout) {
    rest = Buffer.concat([rest, chunk as Buffer]);
    while (rest.length >= size) {
      yield { n: n++, data: new Uint8Array(rest.subarray(0, size)) };
      rest = rest.subarray(size);
    }
  }
  if ((await ended) !== 0)
    throw new Error(`${file} couldn't be read to its end`);
}

type Mark = { t: number; w: number };
type Log = { base: string; seconds: number; mark: Mark; samples: Sample[] };

/** Plays the stop in the simulator and films it to `video`. */
async function record(video: string): Promise<Log> {
  if (
    !(await fetch(`${BASE}/path/${STOP}`).then(
      (r) => r.ok,
      () => false,
    ))
  )
    throw new Error(
      `${BASE}/path/${STOP} doesn't answer: serve the copy to check first`,
    );
  const { udid, booted } = device();
  const openBefore = app();
  let safari: Safari | undefined;
  let film: ChildProcess | undefined;
  try {
    if (!booted) simctl("boot", udid);
    simctl("bootstatus", udid);
    safari = await Safari.open(udid);
    await safari.go(`${BASE}/path/${STOP}`);
    // the mode is chosen, or the first checkpoint waits for it (e2e/choose-mode.ts)
    await safari.run(
      `localStorage.setItem("myrtle-progress-2", JSON.stringify({ v: 2, mode: { mode: "explorer", at: 1, seq: 1 } }))`,
    );
    await safari.go(`${BASE}/path/${STOP}`);
    await wait(2000);
    const helper = "window.__name = (f) => f;"; // tsx names functions with it
    await safari.run(
      `${helper} ${await silence()} (${follow})(${JSON.stringify(OLD)});`,
    );
    if (PART > 1) await safari.press(`Part ${PART} of`);
    await wait(2000);
    film = spawn(
      "xcrun",
      // prettier-ignore
      ["simctl", "io", udid, "recordVideo", "--codec=h264", "--force", video],
      { stdio: ["ignore", "ignore", "pipe"] },
    );
    await new Promise<void>((done, fail) => {
      film!.stderr!.on("data", (d) => /started/i.test(`${d}`) && done());
      film!.on("exit", () => fail(new Error("simctl stopped recording")));
    });
    const mark = await safari.run<Mark>(flash);
    await safari.press("Play");
    await wait(SECONDS * 1000);
    return {
      base: BASE,
      seconds: SECONDS,
      mark,
      samples: await safari.run<Sample[]>("return window.__light"),
    };
  } finally {
    if (film && film.exitCode === null) {
      const ended = new Promise((r) => film!.on("exit", r));
      film.kill("SIGINT");
      await ended;
    }
    await safari?.close();
    if (!booted) simctl("shutdown", udid);
    if (!openBefore.length && !/\(Booted\)/.test(simctl("list", "devices")))
      for (const pid of app()) process.kill(pid);
  }
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const video = join(OUT, "recording.mp4");
  const log = join(OUT, "light.json");
  if (!argv.includes("--again"))
    writeFileSync(log, JSON.stringify(await record(video)));
  const { base, seconds, mark, samples } = JSON.parse(
    readFileSync(log, "utf8"),
  ) as Log;
  if (!samples.some((s) => s.lit))
    throw new Error("no word was lit: the narration didn't play");

  // the page's pixels in the picture, from the flash
  const [vw, vh] = execFileSync(
    "ffprobe",
    // prettier-ignore
    ["-v", "error", "-select_streams", "v", "-show_entries", "stream=width,height", "-of", "csv=p=0", video],
    { encoding: "utf8" },
  )
    .trim()
    .split(",")
    .map(Number);
  const width = mark.w;
  const height = Math.round((vh / vw) * width);
  const faults = new Faults();
  let start: number | undefined;
  let top = 0;
  for await (const { n, data } of frames(video, width, height)) {
    const at = (n / FPS) * 1000;
    if (start === undefined) {
      const mid = width >> 1;
      const rows = Array.from({ length: height }, (_, y) => y).filter((y) =>
        magenta(data, (y * width + mid) * 3),
      );
      if (rows.length < FLASH_SIZE * 0.9) continue;
      start = at;
      top = rows[0] - FLASH_TOP;
    }
    const t = mark.t + at - start;
    const s = settled(samples, t);
    if (!s) continue;
    faults.look(
      { width, height: height - top, data: data.subarray(top * width * 3) },
      s,
      t,
    );
  }
  if (start === undefined)
    throw new Error(
      "the flash isn't in the recording, so its clock is unknown",
    );

  const found = faults.found().map((f) => ({
    ...f,
    from: (f.from - mark.t + start!) / 1000,
    to: (f.to - mark.t + start!) / 1000,
  }));
  const still = (at: number, name: string, vf = `scale=${width}:-1`) =>
    execFileSync("ffmpeg", [
      // prettier-ignore
      ...["-v", "error", "-y", "-ss", at.toFixed(2), "-i", video, "-frames:v", "1"],
      ...["-vf", vf, join(OUT, name)],
    ]);
  // an earlier run's pictures would read as this one's
  for (const old of readdirSync(OUT))
    if (/^fault-\d+-\w+\.png$/.test(old)) rmSync(join(OUT, old));
  for (const [i, f] of found.slice(0, 12).entries())
    still((f.from + f.to) / 2, `fault-${i + 1}-${f.kind}.png`);
  const every = Math.max(1, Math.round(seconds / 24));
  still(0, "sheet.jpg", `fps=1/${every},scale=220:-1,tile=8x3`);

  const report = {
    stop: STOP,
    base,
    oldLight: OLD,
    seconds,
    pictures: faults.looks,
    judged: faults.judged,
    litSeen: faults.seen.size,
    chipsSeen: [...faults.chips],
    faults: found,
  };
  writeFileSync(join(OUT, "report.json"), JSON.stringify(report, null, 2));
  console.log(
    `${faults.looks} pictures read: ${faults.seen.size} different words seen lit, ${faults.chips.size} in chips.`,
  );
  if (faults.seen.size < 5)
    throw new Error(
      `too few lit words to judge the light; look at ${video} yourself`,
    );
  for (const f of found)
    console.log(
      `${f.kind === "stale" ? "Still lit after the voice moved on" : "Not lit while it was said"}: "${f.word}"${f.chip ? " (chip)" : ""}, ${f.from.toFixed(1)} to ${f.to.toFixed(1)} s`,
    );
  console.log(
    found.length
      ? `${found.length} faults in the word light.`
      : "The word light was painted right wherever it could be read.",
  );
  console.log(`Watch it: ${OUT}`);
  process.exitCode = found.length ? 1 : 0;
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 2;
});
