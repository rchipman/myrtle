"use client";
import { useEffect } from "react";
import { INVITE_PARAM } from "@/lib/account/invite";
import { RETURN_PATH } from "@/lib/account/client";

/** /join?code=ABC on to Settings' Account section with ?invite=ABC. */
export function JoinForward() {
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("code");
    window.location.replace(
      code
        ? `${RETURN_PATH}?${INVITE_PARAM}=${encodeURIComponent(code)}#account`
        : RETURN_PATH,
    );
  }, []);
  return (
    <p className="py-12 font-ui text-sm text-ink-muted" role="status">
      Opening your invite…
    </p>
  );
}
