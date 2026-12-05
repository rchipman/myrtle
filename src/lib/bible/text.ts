/**
 * Server-side access to the imported Bible text (data/bible/<translation>/…).
 * Reads per-chapter JSON from disk; never bundled into the client.
 */
import "server-only";
export * from "./text-core";
