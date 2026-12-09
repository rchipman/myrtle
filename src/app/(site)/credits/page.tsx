import { redirect } from "next/navigation";

/**
 * Credits live on How we built this (texts, data, art, sound, typefaces) and
 * Our sources (everything our writing cites). Rob, 2026-12-09: "do we need
 * the credits link in the footer?" No: this old address just goes there.
 */
export default function Page() {
  redirect("/about/how-we-built-this");
}
