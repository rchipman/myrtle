/**
 * What a Spotlight shows under the summary: the quick version of the entity's
 * one sheet. Each fact sits on the slide divided by space, no card in a card
 * (Rob's rule); a fact with nothing behind it isn't drawn.
 */
import Link from "@/components/myrtle/link";
import { EntityChip, type EntityView } from "./entity-chip";

export type SpotlightFactsView = {
  when?: string;
  where: EntityView[];
  people: EntityView[];
  alsoIn: { id: string; title: string; href: string }[];
};

function Fact({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <dt className="type-ui-label-s text-ink-muted">{label}</dt>
      <dd className="mt-(--space-1) text-ink">{children}</dd>
    </div>
  );
}

const Chips = ({ list }: { list: EntityView[] }) => (
  <span className="flex flex-wrap justify-center gap-(--space-2) sm:justify-start">
    {list.map((v) => (
      <EntityChip key={`${v.kind}-${v.id}`} entity={v} size="sm" />
    ))}
  </span>
);

export function SpotlightFacts({
  facts,
  kind,
}: {
  facts: SpotlightFactsView;
  kind: string;
}) {
  const { when, where, people, alsoIn } = facts;
  if (!when && !where.length && !people.length && !alsoIn.length) return null;
  return (
    <dl className="mt-(--space-5) flex flex-col gap-(--space-4) type-ui-body">
      {when && <Fact label="When and where">{when}</Fact>}
      {where.length > 0 && (
        <Fact label={when ? "Places" : "Where"}>
          <Chips list={where} />
        </Fact>
      )}
      {people.length > 0 && (
        <Fact label={kind === "person" ? "People in their life" : "People"}>
          <Chips list={people} />
        </Fact>
      )}
      {alsoIn.length > 0 && (
        <Fact label="Also appears in">
          <span className="flex flex-wrap justify-center gap-x-(--space-4) gap-y-(--space-1) sm:justify-start">
            {alsoIn.map((p) => (
              <Link key={p.id} href={p.href} className="link-underline">
                {p.title}
              </Link>
            ))}
          </span>
        </Fact>
      )}
    </dl>
  );
}
