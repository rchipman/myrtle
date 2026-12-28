import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import doors from "../../content/era-doors.json";
import { googleTrail, gospelsTrail, timelineTrail } from "./timeline-trail";

const PAGES = [
  "eras/page.tsx",
  "eras/[era]/page.tsx",
  "four-gospels/page.tsx",
  "four-gospels/[question]/page.tsx",
];

describe("the timeline's trail", () => {
  it("starts at Read, then the timeline", () => {
    expect(timelineTrail().map((c) => c.href)).toEqual(["/read", "/eras"]);
    expect(
      gospelsTrail({ label: "Four Gospels", href: "/four-gospels" }).map(
        (c) => c.label,
      ),
    ).toEqual(["Read", "Bible timeline", "The Life of Jesus", "Four Gospels"]);
  });

  it("names the Jesus era as its own page does", () => {
    expect(gospelsTrail().at(-1)!.label).toBe(doors.eras.jesus.title);
  });

  it("gives Google the same names in the same order, under Home", () => {
    const trail = gospelsTrail();
    const { __html } = googleTrail(trail).dangerouslySetInnerHTML;
    const names = JSON.parse(__html).itemListElement.map(
      (x: { name: string }) => x.name,
    );
    expect(names).toEqual(["Home", ...trail.map((c) => c.label)]);
  });

  it.each(PAGES)("is the one trail %s draws and gives Google", (page) => {
    const src = readFileSync(`src/app/(site)/${page}`, "utf8");
    expect(src).toMatch(/const trail = (timeline|gospels)Trail\(/);
    expect(src).toContain("<script {...googleTrail(trail)} />");
    expect(src).toContain("<Breadcrumb items={trail} />");
  });

  it("leaves each era page its way to the map", () => {
    const src = readFileSync("src/app/(site)/eras/[era]/page.tsx", "utf8");
    expect(src).toContain("href={`/atlas?era=${door.era}`}");
    expect(src).toContain("Open in the Atlas");
  });
});
