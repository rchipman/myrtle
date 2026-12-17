/**
 * Runs the content validator one at a time across the main repo and every
 * worktree. The lock is a directory under the home folder holding its owner's
 * pid (mkdir is atomic); one whose owner is gone is broken. A run that has to
 * wait says who holds it. Usage: node scripts/validate/locked.mjs [validate args]
 */
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const LOCK =
  process.env.MYRTLE_VALIDATE_LOCK || join(homedir(), ".myrtle-validate.lock");

const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code === "EPERM";
  }
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function holder() {
  try {
    const [pid, cwd] = readFileSync(join(LOCK, "owner"), "utf8").split("\n");
    return { pid: Number(pid), cwd };
  } catch {
    return null;
  }
}

async function acquire() {
  let told = false;
  for (;;) {
    try {
      mkdirSync(LOCK);
      writeFileSync(join(LOCK, "owner"), `${process.pid}\n${process.cwd()}`);
      return;
    } catch (e) {
      if (e.code !== "EEXIST") throw e;
    }
    const h = holder();
    // No owner file yet means its owner is between mkdir and write: wait a beat.
    if (h && !alive(h.pid)) {
      rmSync(LOCK, { recursive: true, force: true });
      continue;
    }
    if (!told && h) {
      console.log(
        `validate: waiting, another validate (pid ${h.pid}, in ${h.cwd}) is running; this one starts when it finishes.`,
      );
      told = true;
    }
    await sleep(500);
  }
}

const release = () => rmSync(LOCK, { recursive: true, force: true });

await acquire();
const child = spawn(
  "npx",
  ["tsx", "scripts/validate/validate.ts", ...process.argv.slice(2)],
  {
    stdio: "inherit",
  },
);
for (const sig of ["SIGINT", "SIGTERM"]) {
  process.on(sig, () => child.kill(sig));
}
child.on("exit", (code, signal) => {
  release();
  process.exit(code ?? (signal ? 1 : 0));
});
