import { describe, expect, it } from "vitest";
import { namedPeople, namesPerson } from "./named-people";

const people = [
  { id: "luke", name: "Luke" },
  { id: "peter", name: "Peter" },
  { id: "shalmaneser", name: "Shalmaneser" },
  { id: "shalmaneser-iii", name: "Shalmaneser III" },
  { id: "judah", name: "Judah" },
  { id: "john-a", name: "John" },
  { id: "john-b", name: "John" },
  { id: "lydia", name: "Lydia" },
];
const places = new Set(["Lydia"]);
const ids = (text: string) =>
  namedPeople(text, people, places).map((p) => p.id);

describe("namedPeople", () => {
  it("finds a person named in their own sense", () => {
    expect(ids("Luke tells of a census.")).toEqual(["luke"]);
    expect(ids("In Luke's day Rome traded with India.")).toEqual(["luke"]);
  });

  it("passes a book cited by its name", () => {
    expect(ids("under Augustus (Luke 2:1)")).toEqual([]);
    expect(ids("and 1 Peter calls wives heirs")).toEqual([]);
    expect(ids("and 1\u00a0Peter calls wives heirs")).toEqual([]);
    expect(ids("as the book of Luke says")).toEqual([]);
  });

  it("still finds a person after a year or a verse ending a paragraph", () => {
    expect(ids("In AD 50 Peter reached Corinth.")).toEqual(["peter"]);
    expect(ids("(Acts 12:1)\nPeter escaped.")).toEqual(["peter"]);
  });

  it("passes a modern person sharing the first name", () => {
    expect(ids("Peter Kuniholm dated the logs")).toEqual([]);
  });

  it("tells Shalmaneser III from the Shalmaneser entry", () => {
    expect(ids("tribute to Shalmaneser III")).toEqual(["shalmaneser-iii"]);
    expect(ids("Shalmaneser took Samaria")).toEqual(["shalmaneser"]);
  });

  it("leaves out eponyms, shared names and place names", () => {
    expect(ids("Judah's exiles went home; John wrote; Lydia traded")).toEqual(
      [],
    );
  });

  it("leaves out a bare name another entry extends", () => {
    const two = [
      { id: "joseph", name: "Joseph" },
      { id: "joseph-of-nazareth", name: "Joseph of Nazareth" },
    ];
    expect(namedPeople("Joseph and Mary went", two, places)).toEqual([]);
  });

  it("counts a name once any match means the person", () => {
    expect(namesPerson("Luke 2:1. Later Luke says more.", "Luke")).toBe(true);
  });
});
