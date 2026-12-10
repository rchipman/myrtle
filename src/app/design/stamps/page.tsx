import { notFound } from "next/navigation";
import { BookAward } from "@/components/myrtle/book-stamp";

/** Mock: the book awards as the reader earns them. Dev only. */
const BOOKS = ["Genesis", "Ruth", "1 Thessalonians", "Mark"];

function Row({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-10">
      <h2 className="type-ui-label">{title}</h2>
      <div className="mt-4 flex flex-wrap items-center gap-8">{children}</div>
    </section>
  );
}

export default function StampsMock() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <h1 className="type-headline-m">Book stamps and seals (mock)</h1>
      <p className="mt-2 max-w-2xl font-reading text-lg text-ink-muted">
        Explorer: the silver stamp on a cream disc. Scholar: a bronze or silver
        seal on the cream disc, and red wax for gold, every answer right.
      </p>
      <Row title="Explorer stamp">
        {BOOKS.map((b) => (
          <BookAward key={b} book={b} earned size={140} />
        ))}
      </Row>
      {(["bronze", "silver", "gold"] as const).map((tier) => (
        <Row key={tier} title={`Scholar seal · ${tier}`}>
          {BOOKS.map((b) => (
            <BookAward key={b} book={b} tier={tier} tested earned size={140} />
          ))}
        </Row>
      ))}
      <Row title="Not yet earned: stamp, then seal">
        <BookAward book="Jonah" earned={false} size={140} />
        <BookAward book="Jonah" tested earned={false} size={140} />
      </Row>
      <section className="mt-10 rounded-xl bg-surface-raised p-6">
        <h2 className="type-ui-label">Side by side, as a shelf</h2>
        <div className="mt-4 flex flex-wrap items-center gap-6">
          <BookAward book="Genesis" earned size={96} />
          <BookAward book="Exodus" tier="bronze" tested earned size={96} />
          <BookAward book="Ruth" tier="gold" tested earned size={96} />
          <BookAward book="Mark" tier="silver" tested earned size={96} />
          <BookAward book="Jonah" earned size={96} />
        </div>
      </section>
    </main>
  );
}
