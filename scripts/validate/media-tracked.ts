/**
 * Every picture and clip content names is in git (media-tracked-check), so
 * CI holds what pre-commit does: scripts/check/media-tracked.mjs.
 */
import type { Issue } from "../../src/lib/content/load";
import { untrackedMedia } from "../check/media-tracked.mjs";

export function checkMediaTracked(root = process.cwd()): Issue[] {
  return untrackedMedia(root).map((b) => ({
    file: b.named,
    path: b.file,
    level: "error",
    message: b.missing
      ? "names a picture or clip that is neither on disk nor in git"
      : `names a picture or clip git isn't tracking (the shared exclude skips it in git add -A): git add -f ${b.file}`,
  }));
}
