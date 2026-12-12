import { permanentRedirect } from "next/navigation";

/** The road is gone (Rob, 2026-12-12): its stations live on as levels on the hub. */
export default function Page() {
  permanentRedirect("/journey");
}
