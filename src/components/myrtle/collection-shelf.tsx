import { Portrait, PortraitPlaceholder } from "./portrait";

export type ShelfItem = {
  id: string;
  name: string;
  portrait?: string;
  collected: boolean;
  note?: string;
};

/**
 * The reader's Collection: places and artifacts earned by finishing their pages.
 * Uncollected items sit on the shelf in monochrome as silhouettes-in-waiting.
 */
export function CollectionShelf({
  items,
  title = "Your collection",
}: {
  items: ShelfItem[];
  title?: string;
}) {
  const got = items.filter((i) => i.collected).length;
  return (
    <section
      aria-label={title}
      className="rounded-xl border border-rule bg-surface-raised p-5"
    >
      <header className="mb-4 flex items-baseline justify-between font-ui">
        <h3 className="text-sm font-semibold">{title}</h3>
        <span className="text-xs text-ink-muted">
          {got} of {items.length} collected
        </span>
      </header>
      <ul className="flex flex-wrap items-start gap-x-6 gap-y-5 border-b-4 border-double border-rule-strong pb-3">
        {items.map((it) => (
          <li
            key={it.id}
            className="flex w-20 flex-col items-center text-center"
          >
            {it.portrait ? (
              <Portrait
                id={it.portrait}
                size={64}
                variant="medallion"
                locked={!it.collected}
                alt=""
              />
            ) : (
              <PortraitPlaceholder
                size={64}
                variant="medallion"
                locked={!it.collected}
              />
            )}
            <span
              className={`mt-2 font-ui text-xs leading-tight ${it.collected ? "font-medium" : "text-ink-muted"}`}
            >
              {it.name}
              <span className="sr-only">
                {it.collected ? " (collected)" : " (not yet collected)"}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
