import { notFound } from "next/navigation";
import { BookStates } from "./book-states";

/**
 * Mock (Rob, 2026-12-12): one book on the shelf in each state it can be in.
 * Unread, in progress, stamped (every chapter read and the reflection, in
 * either mode), and the Scholar seal on top in bronze, silver and gold.
 * Dev only.
 */
export default function BookStatesMock() {
  if (process.env.NODE_ENV === "production") notFound();
  return <BookStates />;
}
