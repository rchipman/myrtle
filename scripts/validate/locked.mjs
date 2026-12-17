/**
 * Runs the content validator one at a time across the main repo and every
 * worktree. The lock is a directory under the home folder (mkdir is atomic)
 * with an owner file: the wrapper's pid, its folder, then the validator's pid.
 * It is stale when none of those pids is running, or when it has had no owner
 * file for 10 seconds. A run that has to wait says who holds it.
 * Usage: node scripts/validate/locked.mjs [validate args]
 */
import { spawn } from "node:child_process";
import {
  appendFileSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const LOCK =
  process.env.MYRTLE_VALIDATE_LOCK || join(homedir(), ".myrtle-validate.lock");
const OWNER = join(LOCK, "owner");
const NO_OWNER_GRACE_MS = 10_000;

const alive = (pid) => {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code === "EPERM";
  }
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** The owner file in `dir`: { pid, cwd, pids } or null when missing or unreadable. */
function readOwner(dir) {
  try {
    const [pid, cwd, child] = readFileSync(join(dir, "owner"), "utf8").split(
      "\n",
    );
    const pids = [Number(pid), Number(child)].filter((n) => n > 0);
    return pids.length ? { pid: Number(pid), cwd, pids } : null;
  } catch {
    return null;
  }
}

/** Remove a lock whose owner is gone, without taking one a new owner just made. */
function breakStale() {
  const aside = `${LOCK}.stale-${process.pid}`;
  try {
    renameSync(LOCK, aside);
  } catch {
    return; // someone else broke it first
  }
  const o = readOwner(aside);
  if (o && o.pids.some(alive)) {
    // It was a live owner's after all: put it back if the spot is free.
    try {
      renameSync(aside, LOCK);
      return;
    } catch {
      /* a newer lock is there; fall through and drop ours */
    }
  }
  rmSync(aside, { recursive: true, force: true });
}

async function acquire() {
  let told = false;
  for (;;) {
    try {
      mkdirSync(LOCK);
      writeFileSync(OWNER, `${process.pid}\n${process.cwd()}\n`);
      return;
    } catch (e) {
      if (e.code !== "EEXIST") throw e;
    }
    const o = readOwner(LOCK);
    if (o) {
      if (!o.pids.some(alive)) {
        breakStale();
        continue;
      }
      if (!told) {
        console.log(
          `validate: waiting, another validate (pid ${o.pid}, in ${o.cwd}) is running; this one starts when it finishes.`,
        );
        told = true;
      }
    } else {
      // No valid owner file: its owner may be between mkdir and write.
      let age = 0;
      try {
        age = Date.now() - statSync(LOCK).mtimeMs;
      } catch {
        continue; // released just now
      }
      if (age > NO_OWNER_GRACE_MS) {
        breakStale();
        continue;
      }
    }
    await sleep(500);
  }
}

/** Give the lock up, but only when it is still ours. */
function release() {
  const o = readOwner(LOCK);
  if (o && o.pid === process.pid)
    rmSync(LOCK, { recursive: true, force: true });
}

await acquire();
const child = spawn(
  "npx",
  ["tsx", "scripts/validate/validate.ts", ...process.argv.slice(2)],
  { stdio: "inherit" },
);
// The validator's pid goes in too, so a killed wrapper doesn't free the lock
// while the validator still runs.
try {
  appendFileSync(OWNER, `${child.pid}\n`);
} catch {
  /* the lock was taken from us; carry on */
}
for (const sig of ["SIGINT", "SIGTERM"]) {
  process.on(sig, () => child.kill(sig));
}
child.on("exit", (code, signal) => {
  release();
  process.exit(code ?? (signal ? 1 : 0));
});
