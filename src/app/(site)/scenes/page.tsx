import { permanentRedirect } from "next/navigation";

/**
 * The painted scenes page grew into the Generated art page (Rob, 2026-12-09:
 * "extend the painted scenes page to cover all generated art and call it
 * generated art"). Old links still land there; the browser keeps a #scene
 * anchor across the redirect.
 */
export default function Page() {
  permanentRedirect("/generated-art");
}
