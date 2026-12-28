"use client";

import { cn } from "@/lib/cn";
import { pageTurn, stampPress } from "./page-sound";
import {
  cloneElement,
  createContext,
  useContext,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import type { CSSProperties, ReactElement, ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Flower } from "@/components/myrtle/brand";
import { INK, PAPER, Stamp } from "./stamp";
import { PathStamp, RibbonSeal, Visa, type SealTier } from "./awards";
import { ARCS, FRAME_OF, arcsPad, type Arc, type Stop } from "./arcs";
import { leafOf } from "@/lib/phone-lift";
import { METAL } from "@/lib/tiers";

/**
 * Mock (Rob, 2026-12-11): the passport as a little book you can flip
 * through. The cover tracks the stamps for each arc; inside, one page per
 * arc. Dev only.
 *
 * Rob, 2026-12-11: finishing a step opens the passport to its page and
 * stamps it, a wooden hand stamp coming down and lifting away.
 */

const LEATHER = "#2f4a35";
const FOIL = "#d4b56a";

function count(arc: Arc) {
  const main = arc.stops.length;
  const got = arc.stops.filter((x) => x.got).length;
  const sides = arc.stops.flatMap((x) => x.side ?? []);
  return {
    main,
    got,
    sides: sides.length,
    sidesGot: sides.filter((x) => x.got).length,
    all: got === main,
  };
}

// ---- pages

const PAPER_GRAIN = [
  // fine grain
  `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.35 0 0 0 0 0.27 0 0 0 0 0.15 0 0 0 0.9 -0.32'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)'/%3E%3C/svg%3E")`,
  // soft mottling
  `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='260' height='370'%3E%3Cfilter id='m'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.012' numOctaves='2' seed='4'/%3E%3CfeColorMatrix values='0 0 0 0 0.55 0 0 0 0 0.45 0 0 0 0 0.25 0 0 0 0.5 -0.18'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23m)'/%3E%3C/svg%3E")`,
].join(", ");

function Paper({
  children,
  side,
}: {
  children: ReactNode;
  side: "left" | "right";
}) {
  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={{
        background: PAPER,
        boxShadow:
          side === "right"
            ? "inset 14px 0 18px -14px rgba(80,60,20,.35), 0 4px 10px rgba(40,30,10,.12)"
            : "inset -14px 0 18px -14px rgba(80,60,20,.35), 0 4px 10px rgba(40,30,10,.12)",
        borderRadius: side === "right" ? "0 6px 6px 0" : "6px 0 0 6px",
      }}
    >
      {/* a little tooth to the paper: fine grain and a soft, uneven tone (Rob, 2026-12-12) */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: PAPER_GRAIN,
          mixBlendMode: "multiply",
          opacity: 0.35,
        }}
      />
      {children}
    </div>
  );
}

/** A stamp ink darkened to a leather's light, body and shade. */
function leather(ink: string): Tone {
  return [darker(ink, 80), darker(ink, 62), darker(ink, 42)];
}

/** A colour mixed toward black, keeping `percent` of it. */
function darker(colour: string, percent: number) {
  return `color-mix(in srgb, ${colour} ${percent}%, black)`;
}

/** Each path's passport has its own leather, as countries' passports do (Rob, 2026-12-12): light, body and shade. */
export type Tone = [string, string, string];
export const TONES: Record<string, Tone> = {
  "whole-story": ["#3b5b42", LEATHER, "#233a29"],
  christmas: ["#7a2f34", "#5e2026", "#3f1418"],
  "the-exodus": ["#33476a", "#24344f", "#172338"],
  "jesus-in-the-old-testament": ["#5a3a58", "#432a42", "#2c1b2c"],
  "how-we-got-the-bible": ["#5a4632", "#433424", "#2c2218"],
  "easter-week": ["#4b4470", "#373257", "#24203a"],
  "pauls-journeys": ["#2f5d5f", "#22484a", "#163233"],
  "the-parables": ["#5d5f2e", "#47491f", "#2f3014"],
  "women-of-the-bible": ["#6e3a4a", "#552b39", "#3a1c26"],
  // the five entity paths (Rob, 2026-12-16), each a stamp ink darkened to
  // leather: fire, the sea, the ark's violet, grey stone, the river
  elijah: leather(INK.red),
  peter: leather(INK.blue),
  "the-ark": leather(INK.violet),
  bethel: leather(INK.silver),
  "the-jordan": leather(INK.green),
  abraham: leather(INK.gold),
  jerusalem: leather(INK.blue),
  joseph: leather(INK.green),
  babylon: leather(INK.red), // fired brick
  jesus: leather(INK.bronze), // the brown of the road
  paul: leather(INK.violet), // a prison letter's ink
  "the-cross": leather(INK.silver), // the iron of the nails
  david: leather(INK.green), // the pasture he was called in from
  ruth: leather(INK.bronze), // a barley field after harvest
  "the-temple": leather(INK.silver), // the pale stone of the house
  mary: leather(INK.blue), // the blue painters gave her cloak
  egypt: leather(INK.gold), // desert sand, and grain
  "the-tablets": leather(INK.silver), // cut stone
  moses: leather(INK.red), // the fire in the bush
  "the-bronze-serpent": leather(INK.bronze), // the bronze itself
  // the gold of the award metals, darkened to leather: a royal ochre
  "line-of-david": [
    darker(METAL.gold.ink, 80),
    darker(METAL.gold.ink, 62),
    darker(METAL.gold.ink, 42),
  ],
};

/** A passport's look, as each deck has its own back (Rob, 2026-12-12): leather, foil emblem and border. */
export type Look = keyof typeof TONES;

const EMBLEM: Record<string, ReactNode> = {
  christmas: (
    <g
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinejoin="round"
    >
      <path d="M0 -21 L3.5 -4 L18 0 L3.5 4 L0 21 L-3.5 4 L-18 0 L-3.5 -4 Z" />
      <path
        d="M0 -10 L1.5 -1.5 L10 0 L1.5 1.5 L0 10 L-1.5 1.5 L-10 0 L-1.5 -1.5 Z"
        transform="rotate(45)"
      />
      <circle r="2" fill="currentColor" />
    </g>
  ),
  "the-exodus": (
    <g
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    >
      <path d="M-20 -9 q5 -5 10 0 t10 0 t10 0 t10 0" />
      <path d="M-20 0 q5 -5 10 0 t10 0 t10 0 t10 0" />
      <path d="M-20 9 q5 -5 10 0 t10 0 t10 0 t10 0" />
      <path d="M-20 18 q5 -5 10 0 t10 0 t10 0 t10 0" opacity=".6" />
    </g>
  ),
  "jesus-in-the-old-testament": (
    <g
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M-13 20 L-10 6 Q0 3 10 6 L13 20 Z" />
      <ellipse cx="0" cy="6" rx="10" ry="2.6" />
      <path d="M2 5 C2 -4 -2 -10 3 -20" />
      <path d="M2.4 -3 C7 -5 10 -9 11 -14 C6 -13 3 -9 2.4 -3 Z" />
      <path d="M1.6 -10 C-3 -11 -7 -15 -8 -19 C-3 -19 0 -15 1.6 -10 Z" />
    </g>
  ),
  "how-we-got-the-bible": (
    <g
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinejoin="round"
    >
      <path d="M0 -7 C-6 -11 -14 -11 -20 -8 V12 C-14 9 -6 9 0 13 C6 9 14 9 20 12 V-8 C14 -11 6 -11 0 -7 Z" />
      <path d="M0 -7 V13" />
      <path
        d="M-16 -3 C-12 -5 -7 -5 -4 -3 M-16 2 C-12 0 -7 0 -4 2 M16 -3 C12 -5 7 -5 4 -3 M16 2 C12 0 7 0 4 2"
        opacity=".7"
      />
    </g>
  ),
  // the empty tomb at dawn, its stone rolled away
  "easter-week": (
    <g
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M-21 16 H21" />
      <path d="M-15 16 V2 A9 9 0 0 1 3 2 V16" />
      <circle cx="12" cy="9" r="7" />
      <path d="M-6 -12 V-19 M-15 -9 L-19 -14 M3 -9 L7 -14" opacity=".75" />
    </g>
  ),
  // a sailing ship on the sea
  "pauls-journeys": (
    <g
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M-19 7 H19 L13 15 H-13 Z" />
      <path d="M0 7 V-21" />
      <path d="M-12 -15 Q0 -12 12 -15 V1 Q0 4 -12 1 Z" />
      <path d="M-20 20 q5 -3 10 0 t10 0 t10 0 t10 0" opacity=".6" />
    </g>
  ),
  // a clay lamp, lit
  "the-parables": (
    <g
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M-18 6 Q-18 14 0 14 Q14 14 20 4 L12 4 Q4 -1 -8 1 Q-18 2 -18 6 Z" />
      <path d="M-18 7 Q-24 5 -21 0" />
      <path d="M-4 4 A3 1.5 0 0 0 2 4" opacity=".7" />
      <path d="M16 1 C13 -6 16 -12 17 -18 C21 -11 22 -5 17 1" />
    </g>
  ),
  // a water jar, as carried to the well
  "women-of-the-bible": (
    <g
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M-6 -19 H6" />
      <path d="M-4 -19 V-12 C-14 -8 -15 6 -8 16 H8 C15 6 14 -8 4 -12 V-19" />
      <path d="M-5 -10 C-14 -12 -14 -2 -9 -2 M5 -10 C14 -12 14 -2 9 -2" />
      <path d="M-11 3 H11" opacity=".6" />
    </g>
  ),
  // a crown, for David's throne
  "line-of-david": (
    <g
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M-17 9 L-19 -10 L-9 -1 L0 -16 L9 -1 L19 -10 L17 9 Z" />
      <path d="M-17 15 H17 M-17 9 V15 M17 9 V15" />
      <circle cx="-19" cy="-12.5" r="1.6" fill="currentColor" />
      <circle cy="-18.5" r="1.6" fill="currentColor" />
      <circle cx="19" cy="-12.5" r="1.6" fill="currentColor" />
      <path d="M0 2 L3 5 L0 8 L-3 5 Z" opacity=".7" />
    </g>
  ),
  // a lyre, the harp he played for Saul
  david: (
    <g
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M-9 13 C-18 2 -14 -11 -9 -20 M9 13 C18 2 14 -11 9 -20" />
      <path d="M-13 -14 H13" />
      <path d="M-9 13 Q0 21 9 13 Z" />
      <path d="M-5 -14 V13 M0 -14 V13 M5 -14 V13" opacity=".7" />
    </g>
  ),
  // a tied sheaf of barley, from the field she gleaned
  ruth: (
    <g
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M-9 19 L0 3 L9 19 M-4 19 L0 3 L4 19" />
      <path d="M-4 6 H4" />
      <path d="M0 3 V-13 M0 3 L-8 -10 M0 3 L8 -10 M0 3 L-14 -4 M0 3 L14 -4" />
      <path d="M0 -13 q-3 -4 0 -9 q3 5 0 9 M-8 -10 q-5 -3 -4 -8 q5 3 4 8 M8 -10 q5 -3 4 -8 q-5 3 -4 8" />
      <path
        d="M-14 -4 q-5 0 -7 -5 q6 0 7 5 M14 -4 q5 0 7 -5 q-6 0 -7 5"
        opacity=".7"
      />
    </g>
  ),
  // the temple's front, with the glory over it
  "the-temple": (
    <g
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M-18 19 H18 M-15 15 H15 M-13 15 V-3 M13 15 V-3" />
      <path d="M-16 -3 H16 V-7 H-16 Z" />
      <path d="M-8 15 V0 M8 15 V0 M-4 15 V4 a4 4 0 0 1 8 0 V15" />
      <path
        d="M0 -11 V-20 M-6 -11 L-10 -18 M6 -11 L10 -18 M-12 -11 L-18 -15 M12 -11 L18 -15"
        opacity=".7"
      />
    </g>
  ),
  // a heart with what she kept inside it
  mary: (
    <g
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M0 17 C-14 7 -19 0 -19 -7 C-19 -14 -14 -18 -9 -18 C-5 -18 -2 -16 0 -12 C2 -16 5 -18 9 -18 C14 -18 19 -14 19 -7 C19 0 14 7 0 17 Z" />
      <path d="M0 9 V-3 M0 5 C-5 4 -7 1 -7 -3 C-3 -2 -1 1 0 5 M0 2 C5 1 7 -2 7 -6 C3 -5 1 -2 0 2" />
      <path d="M0 -3 C-3 -5 -3 -8 0 -11 C3 -8 3 -5 0 -3" opacity=".7" />
    </g>
  ),
  // Moses' staff, and the bush burning beside it
  moses: (
    <g
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M-11 21 V-13 C-11 -21 -1 -21 -1 -14 C-1 -10 -6 -10 -6 -13" />
      <path d="M8 21 V9 M8 15 L2 9 M8 13 L14 7" />
      <path d="M8 9 C0 9 -2 1 3 -5 C4 -1 6 -2 7 -10 C12 -6 11 -2 13 -4 C18 2 16 9 8 9 Z" />
      <path d="M8 6 C5 4 6 1 8 -2 C10 1 11 4 8 6" opacity=".7" />
      <path d="M-17 21 H17" opacity=".7" />
    </g>
  ),
  // the bronze snake wound around its pole
  "the-bronze-serpent": (
    <g
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        d="M0 21 V15 M0 8 V3 M0 -4 V-8 M0 -14 V-21 M-9 21 H9"
        opacity=".7"
      />
      <path d="M8 18 C2 19 -9 17 -9 12 C-9 6 9 9 9 3 C9 -3 -9 0 -9 -6 C-9 -12 3 -9 7 -12 C10 -14 10 -19 5 -19 C2 -19 1 -17 3 -15" />
    </g>
  ),
  // the two tablets, one of them cracked across
  "the-tablets": (
    <g
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M-17 15 V-7 a7.5 7.5 0 0 1 15 0 V15 Z M2 15 V-7 a7.5 7.5 0 0 1 15 0 V15 Z" />
      <path d="M2 4 L7 1 L10 6 L17 2" />
      <path
        d="M-13 -5 H-6 M-13 0 H-6 M-13 5 H-6 M-13 10 H-6 M6 -5 H13 M6 10 H13"
        opacity=".7"
      />
    </g>
  ),
  // papyrus by the river, one stem whole and one bent
  egypt: (
    <g
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M-5 13 V-6 M-5 -6 L-14 -13 M-5 -6 L-10 -17 M-5 -6 V-19 M-5 -6 L0 -17 M-5 -6 L4 -13 M-14 -13 Q-5 -22 4 -13" />
      <path d="M7 13 V0 L14 5 M14 5 L19 3 M14 5 L19 8 M14 5 L15 11 M19 3 Q21 9 15 11" />
      <path d="M-19 15 Q-14 12 -9 15 T1 15 T11 15 T19 15" opacity=".7" />
    </g>
  ),
  // a flame, for the fire on Carmel and the chariot
  elijah: (
    <g
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M0 20 C-12 20 -16 10 -11 0 C-9 5 -6 6 -5 4 C-7 -6 -2 -14 4 -21 C4 -12 15 -6 14 6 C13 15 8 20 0 20 Z" />
      <path
        d="M0 16 C-5 16 -7 11 -4 6 C-2 9 0 8 0 6 C1 9 6 10 5 13 C4 15 2 16 0 16 Z"
        opacity=".7"
      />
    </g>
  ),
  // a key, for the keys of the kingdom
  peter: (
    <g
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="0" cy="-12" r="7" />
      <circle cx="0" cy="-12" r="2.5" opacity=".7" />
      <path d="M0 -5 V20" />
      <path d="M0 11 H7 M0 16 H5" />
    </g>
  ),
  // the ark: a chest on its poles, two wings over the lid
  "the-ark": (
    <g
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M-14 -2 H14 V16 H-14 Z" />
      <path d="M-21 7 H21" />
      <path d="M-14 -2 C-12 -10 -6 -15 -1 -17 C-3 -11 -3 -6 -2 -2" />
      <path d="M14 -2 C12 -10 6 -15 1 -17 C3 -11 3 -6 2 -2" />
      <path d="M-10 12 H10" opacity=".6" />
    </g>
  ),
  // the ladder of Jacob's dream
  bethel: (
    <g
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M-9 20 L-4 -20 M9 20 L4 -20" />
      <path d="M-8.3 14 H8.3 M-7.5 7 H7.5 M-6.6 0 H6.6 M-5.8 -7 H5.8 M-5 -14 H5" />
      <path
        d="M-16 -16 l2 2 M16 -16 l-2 2 M-18 -6 h3 M18 -6 h-3"
        opacity=".6"
      />
    </g>
  ),
  // stones piled by the river
  "the-jordan": (
    <g
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M-12 6 C-13 1 -8 -1 -3 0 C1 1 2 6 -2 7 Z" />
      <path d="M2 7 C1 2 6 0 11 1 C14 2 14 6 11 7 Z" />
      <path d="M-6 -1 C-7 -7 -2 -9 3 -8 C7 -7 7 -2 4 0" />
      <path d="M-3 -9 C-4 -14 0 -16 3 -15 C6 -14 5 -10 3 -9" />
      <path d="M-20 13 q5 -3 10 0 t10 0 t10 0 t10 0" />
      <path d="M-20 19 q5 -3 10 0 t10 0 t10 0 t10 0" opacity=".6" />
    </g>
  ),
};

/** A small word in a cover's name ("the", "in the"), set between two foil rules. */
function Small({ children }: { children: string }) {
  return (
    <span
      className={`mx-auto my-1.5 flex items-center gap-2 whitespace-nowrap ${children.length > 6 ? "w-[11.5rem] text-[0.45em] tracking-[0.22em]" : "w-[10.5rem] text-[0.55em] tracking-[0.3em]"}`}
    >
      <span className="h-px flex-1 bg-current opacity-60" />
      {children}
      <span className="h-px flex-1 bg-current opacity-60" />
    </span>
  );
}

/** The foil border inside the cover's edge: one rule, or the path's own. */
function CoverFrame({ look, foil = FOIL }: { look: string; foil?: string }) {
  const line = `${foil}66`;
  const box = "absolute rounded-[4px]";
  if (look === "christmas")
    return (
      <>
        <div
          className={`${box} inset-[9px] border`}
          style={{ borderColor: line }}
        />
        <div
          className={`${box} inset-[13px] border`}
          style={{ borderColor: line }}
        />
      </>
    );
  if (look === "the-exodus")
    return (
      <div
        className={`${box} inset-[10px] border-[1.5px] border-dashed`}
        style={{ borderColor: line }}
      />
    );
  if (look === "how-we-got-the-bible")
    return (
      <>
        <div
          className={`${box} inset-[9px] border`}
          style={{ borderColor: `${foil}40` }}
        />
        <div
          className={`${box} inset-[13px] border-2 border-dotted`}
          style={{ borderColor: line }}
        />
      </>
    );
  if (look === "jesus-in-the-old-testament")
    return (
      <>
        <div
          className={`${box} inset-[12px] border`}
          style={{ borderColor: line }}
        />
        {(
          [
            "top-[8px] left-[8px]",
            "top-[8px] right-[8px]",
            "bottom-[8px] left-[8px]",
            "bottom-[8px] right-[8px]",
          ] as const
        ).map((at) => (
          <span
            key={at}
            className={`absolute ${at} block size-[9px] rotate-45 border`}
            style={{ borderColor: foil, background: LEATHER_DARK }}
          />
        ))}
      </>
    );
  if (look === "easter-week")
    return (
      <div
        className="absolute inset-[10px] rounded-[16px] border"
        style={{ borderColor: line }}
      />
    );
  if (look === "women-of-the-bible")
    return (
      <div
        className={`${box} inset-[9px] border-[3px] border-double`}
        style={{ borderColor: line }}
      />
    );
  if (look === "the-parables")
    return (
      <>
        <div
          className={`${box} inset-[10px] border`}
          style={{ borderColor: line }}
        />
        <div
          className={`${box} inset-[14px] border border-dotted`}
          style={{ borderColor: `${foil}40` }}
        />
      </>
    );
  if (look === "pauls-journeys")
    return (
      <>
        <div
          className={`${box} inset-[10px] border`}
          style={{ borderColor: line }}
        />
        {(
          [
            "top-[7px] left-[7px]",
            "top-[7px] right-[7px]",
            "bottom-[7px] left-[7px]",
            "bottom-[7px] right-[7px]",
          ] as const
        ).map((at) => (
          <span
            key={at}
            className={`absolute ${at} block size-[7px] rounded-full border`}
            style={{ borderColor: foil, background: LEATHER_DARK }}
          />
        ))}
      </>
    );
  return (
    <div
      className={`${box} inset-[10px] border`}
      style={{ borderColor: line }}
    />
  );
}

const LEATHER_DARK = "rgba(0,0,0,.35)";

/** The open passport's path: its name and the ink of its last stamp. */
const PathOf = createContext({
  name: "The Whole Story",
  ink: INK.green as string,
});

/** The open passport's leather, so every lining, cover and back matches its path. */
const ToneOf = createContext<Tone>(TONES["whole-story"]);

function Leather({
  children,
  side,
  tone: given,
}: {
  children?: ReactNode;
  side: "left" | "right";
  tone?: Tone;
}) {
  const inherited = useContext(ToneOf);
  const tone = given ?? inherited;
  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={{
        background: `radial-gradient(120% 90% at 30% 20%, ${tone[0]} 0%, ${tone[1]} 55%, ${tone[2]} 100%)`,
        borderRadius: side === "right" ? "2px 8px 8px 2px" : "8px 2px 2px 8px",
        boxShadow:
          "inset 0 0 0 1px rgba(0,0,0,.25), inset 0 0 22px rgba(0,0,0,.35)",
      }}
    >
      {children}
    </div>
  );
}

export function Cover({
  arcs,
  seal,
  fresh,
  simple = false,
  title = "The Whole Story",
  look = "whole-story",
  fraction,
  bar,
  foil = FOIL,
  noBar = false,
}: {
  arcs: Arc[];
  /** The cover's foil: a finished passport's metal on My Journey. */
  foil?: string;
  /** No share bar of its own: the shelf draws one over it. */
  noBar?: boolean;
  /** Where the share bar sits, in cover px from the top, to line up with other covers beside it. */
  bar?: { top: number; width: number; height: number };
  /** Another path's passport (the shelf on My Journey): its name, look and share stamped. */
  title?: string;
  look?: string;
  fraction?: number;
  /** Plain, as the small one on the home card: the flower, the name and one foil line, no tracker (Rob, 2026-12-12). */
  simple?: boolean;
  /** The Scholar seal on its ribbon, once pressed; the cover is unchanged under it. */
  seal: SealTier | null;
  fresh: string | null;
}) {
  const total = arcs.reduce((n, a) => n + count(a).got + count(a).sidesGot, 0);
  const of = arcs.reduce((n, a) => n + count(a).main + count(a).sides, 0);
  const uid = useId().replace(/:/g, "");
  const share = fraction ?? total / of;
  // a long name with "in the" stacks in three lines: Jesus / in the / Old Testament
  const split = /^(.+?) (in the) (.+)$/i.exec(title);
  // and a leading "The" goes small above the name (Rob, 2026-12-12)
  const lead = split ? null : /^(the|how we got) (.+)$/i.exec(title);
  const long = title.length > 16 && !split && !lead;
  return (
    <Leather side="right" tone={TONES[look] ?? TONES["whole-story"]}>
      <CoverFrame look={look} foil={foil} />
      <div
        className="relative flex h-full flex-col items-center px-6 pt-7 text-center"
        style={{ color: foil }}
      >
        {!simple && (
          <p className="font-ui text-[0.6rem] uppercase tracking-[0.32em] opacity-80">
            Myrtle
          </p>
        )}
        <svg
          viewBox="-24 -24 48 48"
          width={simple ? 70 : 44}
          height={simple ? 70 : 44}
          className={simple ? "mt-10" : "mt-2"}
          aria-hidden
        >
          {EMBLEM[look] ?? (
            <g
              style={
                {
                  "--gilt": "transparent",
                  "--flower-line": foil,
                  "--flower-heart": foil,
                } as CSSProperties
              }
            >
              <Flower detail={false} />
            </g>
          )}
        </svg>
        <h3
          className={`${simple ? (long ? "mt-4 text-[1.45rem]" : "mt-4 text-[1.9rem]") : "mt-2 text-[1.35rem]"} leading-tight tracking-[0.12em] uppercase`}
          style={{ fontFamily: "var(--font-im-fell), Georgia, serif" }}
        >
          {split ? (
            <>
              <span
                className={split[1].length > 6 ? "block text-[0.8em]" : "block"}
              >
                {split[1]}
              </span>{" "}
              {/* "in the" small between rules (Rob, 2026-12-12) */}
              <Small>{split[2]}</Small>{" "}
              <span
                className={split[3].length > 6 ? "block text-[0.8em]" : "block"}
              >
                {split[3]}
              </span>
            </>
          ) : lead ? (
            <>
              <Small>{lead[1]}</Small> {lead[2]}
            </>
          ) : (
            title
          )}
        </h3>
        {simple && noBar ? null : simple ? (
          <span
            className={
              bar
                ? "absolute left-1/2 block -translate-x-1/2 overflow-hidden rounded-full bg-[#d4b56a33]"
                : "mb-10 mt-auto block h-[6px] w-[9.5rem] overflow-hidden rounded-full bg-[#d4b56a33]"
            }
            style={bar}
          >
            <span
              className="block h-full rounded-full"
              style={{ width: `${share * 100}%`, background: FOIL }}
            />
          </span>
        ) : (
          <>
            <p className="font-ui text-[0.6rem] uppercase tracking-[0.3em] opacity-80">
              Passport
            </p>

            <Tracker arcs={arcs} ink={FOIL} />
            <p className="mt-auto pb-6 font-ui text-[0.6rem] uppercase tracking-[0.2em] opacity-75">
              {arcs.every((a) => count(a).all)
                ? "Path complete"
                : `${total} of ${of} stamps`}
            </p>
          </>
        )}
      </div>
      {seal && (
        // Every step stamped and the path test passed: the wax seal set on the
        // cover's top left corner, on its ribbon
        <div
          className="absolute left-[12px] top-[8px]"
          style={{
            transform: "rotate(6deg)",
            animation:
              fresh === "seal"
                ? "ps-drop .7s cubic-bezier(.3,.1,.3,1) both"
                : undefined,
          }}
        >
          <RibbonSeal
            id={`cover-seal-${uid}`}
            label={title}
            tier={seal}
            size={56}
          />
        </div>
      )}
    </Leather>
  );
}

/** On a phone's single pages, opens an arc's page from its row on the summary (passport-fits-phone). */
const ToArc = createContext<((arc: number) => void) | null>(null);

/** One row per arc, a pip per stop, a small diamond per side stop: on the full cover, or inside the plain one (Rob, 2026-12-12). */
function Tracker({ arcs, ink }: { arcs: Arc[]; ink: string }) {
  const toArc = useContext(ToArc);
  return (
    <>
      {/* The tracker: one row per arc, a pip per stop, a small diamond per side stop. */}
      <ul className="mt-5 w-full space-y-[7px]">
        {arcs.map((a, i) => {
          const c = count(a);
          const Row = toArc ? "button" : "span";
          return (
            <li key={a.n}>
              <Row
                {...(toArc && {
                  type: "button" as const,
                  onClick: () => toArc(i),
                  "aria-label": `Arc ${a.n}, ${a.title}: ${c.got} of ${c.main} stamps`,
                })}
                className={cn(
                  "grid w-full grid-cols-[1.6rem_1fr_auto] items-center gap-2 text-left",
                  toArc &&
                    "-my-0.5 rounded-sm py-0.5 hover:bg-on-ink/10 focus-visible:outline-1 focus-visible:outline-current",
                )}
              >
                <span
                  className="text-right text-[0.7rem]"
                  style={{
                    fontFamily: "var(--font-im-fell), Georgia, serif",
                    opacity: c.got ? 1 : 0.6,
                  }}
                >
                  {a.n}
                </span>
                <span className="flex items-center gap-[5px]">
                  {a.stops.map((x) => (
                    <span key={x.id} className="flex items-center gap-[3px]">
                      <span
                        className="block size-[9px] rounded-full border"
                        style={{
                          borderColor: ink,
                          background: x.got ? ink : "transparent",
                          opacity: x.got ? 1 : 0.55,
                        }}
                      />
                      {(x.side ?? []).map((y) => (
                        <span
                          key={y.id}
                          className="block size-[6px] rotate-45 border"
                          style={{
                            borderColor: ink,
                            background: y.got ? ink : "transparent",
                            opacity: y.got ? 1 : 0.55,
                          }}
                        />
                      ))}
                    </span>
                  ))}
                </span>
                <span className="font-ui text-[0.58rem] tabular-nums opacity-75">
                  {c.all ? "✓" : `${c.got}/${c.main}`}
                </span>
              </Row>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function InsideCover({ arcs }: { arcs?: Arc[] }) {
  const { name } = useContext(PathOf);
  if (arcs) {
    // the plain cover's tracker moves to this first page, foil on the
    // leather of the cover's inside, as it was on the cover (Rob, 2026-12-12)
    const total = arcs.reduce(
      (n, a) => n + count(a).got + count(a).sidesGot,
      0,
    );
    const of = arcs.reduce((n, a) => n + count(a).main + count(a).sides, 0);
    return (
      <Leather side="left">
        <div
          className="absolute inset-[10px] rounded-[4px] border"
          style={{ borderColor: `${FOIL}66` }}
        />
        <div
          className="relative flex h-full flex-col items-center px-7 pt-9 text-center"
          style={{ color: FOIL }}
        >
          <p className="font-ui text-[0.6rem] uppercase tracking-[0.25em] opacity-80">
            This passport
          </p>
          <p
            className="mt-2 text-[0.95rem] leading-snug"
            style={{ fontFamily: "var(--font-im-fell), Georgia, serif" }}
          >
            {name === "The Whole Story"
              ? "Every stop on the Whole Story stamps a page; side stops leave a smaller stamp beside it."
              : "Each step on this path leaves a stamp, and each part ends with its own visa."}
          </p>
          <Tracker arcs={arcs} ink={FOIL} />
          <p className="mt-auto pb-7 font-ui text-[0.6rem] uppercase tracking-[0.2em] opacity-80">
            {arcs.every((a) => count(a).all)
              ? "Path complete"
              : `${total} of ${of} stamps`}
          </p>
        </div>
      </Leather>
    );
  }
  return (
    <Paper side="left">
      <div className="flex h-full flex-col justify-center gap-3 px-7 text-center text-[#5e5240]">
        <p className="font-ui text-[0.6rem] uppercase tracking-[0.25em] text-[#8a7b5f]">
          This passport
        </p>
        <p
          className="text-[1.05rem] leading-snug"
          style={{ fontFamily: "var(--font-im-fell), Georgia, serif" }}
        >
          Every stop on the Whole Story stamps a page. Side stops leave a
          smaller stamp beside the stop they branch from. Finish an arc and its
          award goes at the foot of the page.
        </p>
        <div className="mx-auto mt-2 flex items-center gap-3 font-ui text-[0.6rem] text-[#8a7b5f]">
          <span className="flex items-center gap-1">
            <span className="block size-[9px] rounded-full bg-[#8a7b5f]" /> stop
          </span>
          <span className="flex items-center gap-1">
            <span className="block size-[6px] rotate-45 bg-[#8a7b5f]" /> side
            stop
          </span>
        </div>
      </div>
    </Paper>
  );
}

// The room an arc page leaves for its stamps once the heading, the visa and
// the footer are in. A crowded arc gets more columns and smaller cells so the
// visa always fits; the stamps run a little past their cells and overlap,
// the way they do in a real passport.
const GRID_W = 228;
const GRID_H = 198;
const OVERLAP = 1.15;
function fitGrid(n: number) {
  let best = { cols: 3, cell: 0, size: 0 };
  for (const cols of [3, 4, 5]) {
    const rows = Math.ceil(n / cols);
    const cell = Math.floor(Math.min(GRID_W / cols, GRID_H / rows)) - 2;
    const size = Math.min(80, Math.round(cell * OVERLAP));
    if (size > best.size) best = { cols, cell, size };
  }
  // Stamps may overlap each other but not the page margin: inset the grid
  // by however far the outer stamps would hang past it (plus a little for
  // their tilt), solving for the narrower cells that inset leaves.
  const { cols, size } = best;
  const inset = Math.max(0, (size + 4 - GRID_W / cols) / (2 * (1 - 1 / cols)));
  return { ...best, inset: Math.ceil(inset) };
}

function ArcPage({
  arc,
  index,
  side,
  fresh,
  visa,
}: {
  arc: Arc;
  index: number;
  side: "left" | "right";
  fresh: string | null;
  visa: boolean;
}) {
  const path = useContext(PathOf);
  const c = count(arc);
  const fit = fitGrid(
    arc.stops.reduce((k, x) => k + 1 + (x.side?.length ?? 0), 0),
  );
  return (
    <Paper side={side}>
      <div className="flex h-full flex-col px-4 pb-3 pt-4">
        <div className="border-b border-[#d8caa9] pb-1.5 font-ui uppercase text-[#7a6b4f]">
          <p className="text-[0.6rem] tracking-[0.16em]">
            Arc {arc.n} · {arc.title}
          </p>
          <p className="text-[0.5rem] tracking-[0.14em] text-[#a3967a]">
            {arc.books}
          </p>
        </div>
        <div
          className="mt-2 grid content-start items-center justify-items-center"
          style={{
            gridTemplateColumns: `repeat(${fit.cols}, minmax(0, 1fr))`,
            gridAutoRows: fit.cell,
            paddingInline: fit.inset,
          }}
        >
          {arc.stops.flatMap((x) => {
            const main = (
              <Inking key={x.id} id={x.id} on={fresh === x.id}>
                <Stamp
                  id={`fp-${x.id}`}
                  place={x.place}
                  date={x.date}
                  drawing={x.drawing ?? "uz"}
                  frame={FRAME_OF[x.id] ?? x.frame}
                  ink={arc.ink}
                  state={!x.got ? "empty" : x.gilt ? "gilt" : "plain"}
                  size={fit.size}
                />
              </Inking>
            );
            const sides = (x.side ?? []).map((y) => (
              <Inking key={y.id} id={y.id} on={fresh === y.id}>
                <Stamp
                  id={`fp-${y.id}`}
                  place={y.place}
                  date={y.date}
                  drawing={y.drawing ?? "uz"}
                  frame={FRAME_OF[y.id] ?? y.frame}
                  ink={arc.ink}
                  state={!y.got ? "empty" : y.gilt ? "gilt" : "plain"}
                  size={Math.round(fit.size * 0.72)}
                />
              </Inking>
            ));
            return [main, ...sides];
          })}
        </div>
        <div className="mt-auto flex justify-center pb-2">
          <Inking id={`visa-${arc.n}`} on={fresh === `visa-${arc.n}`}>
            <Visa
              id={`visa-${arc.n}`}
              n={arc.n}
              title={arc.title}
              ink={arc.ink}
              path={path.name}
              state={visa ? "inked" : "empty"}
            />
          </Inking>
        </div>
        <div className="flex justify-between font-ui text-[0.55rem] text-[#a3967a]">
          <span>
            {c.got} of {c.main} stops
            {c.sides ? ` · ${c.sidesGot} of ${c.sides} side` : ""}
          </span>
          {/* the page's number: the summary inside the cover is page 1, as
              the page count under the book says (passport-fits-phone) */}
          <span>{index + 2}</span>
        </div>
      </div>
    </Paper>
  );
}

// ---- the stamping: a wooden hand stamp, built in 3D, drops onto the page,
// presses, lifts away, and the ink is there. Reduced motion: the ink simply
// fades in and the hand stamp stays away.

export const STAMP_MS = 1600;

/**
 * On a phone the hand stamp rises and tilts less: a full rise swings it over
 * the screen's edges, and its shadow spreads less. A visa's long block, nearly the page's width, only
 * tilts down onto it.
 */
export const phoneHand = (wide: boolean) =>
  ({
    "--ps-lift": wide ? 0 : 0.12,
    "--ps-turn": wide ? 0.25 : 0.6,
    "--ps-spread": wide ? 0.05 : 0.5,
  }) as CSSProperties;

export const STAMPING = `
@keyframes ps-3d {
  0% { transform: translateZ(calc(300px * var(--ps-lift, 1))) rotateX(calc(24deg * var(--ps-turn, 1))) rotateY(calc(-16deg * var(--ps-turn, 1))) rotateZ(calc(-8deg * var(--ps-turn, 1))) }
  36% { transform: translateZ(10px) rotateX(calc(3deg * var(--ps-turn, 1))) rotateY(calc(-2deg * var(--ps-turn, 1))) rotateZ(0deg) }
  42% { transform: translateZ(-1px) rotateX(0deg) rotateY(0deg) }
  52% { transform: translateZ(0px) }
  62% { transform: translateZ(calc(36px * var(--ps-lift, 1))) rotateX(calc(-6deg * var(--ps-turn, 1))) rotateY(calc(3deg * var(--ps-turn, 1))) }
  100% { transform: translateZ(calc(360px * var(--ps-lift, 1))) rotateX(calc(-22deg * var(--ps-turn, 1))) rotateY(calc(14deg * var(--ps-turn, 1))) rotateZ(calc(6deg * var(--ps-turn, 1))) }
}
@keyframes ps-3d-fade {
  0% { opacity: 0 } 10%, 70% { opacity: 1 } 100% { opacity: 0 }
}
@keyframes ps-shadow {
  0% { opacity: 0; transform: translate(-50%, -50%) scale(calc(1 + 0.6 * var(--ps-spread, 1))) }
  36%, 52% { opacity: .45; transform: translate(-50%, -50%) scale(1) }
  100% { opacity: 0; transform: translate(-50%, -50%) scale(calc(1 + 0.8 * var(--ps-spread, 1))) }
}
@keyframes ps-ink {
  0%, 40% { opacity: 0; transform: scale(1.06); filter: blur(1.2px) }
  48% { opacity: .95; transform: scale(1.02); filter: blur(.5px) }
  100% { opacity: 1; transform: scale(1); filter: blur(0) }
}
@keyframes ps-under {
  0%, 39% { opacity: 1 }
  41%, 100% { opacity: 0 }
}
@keyframes ps-thud {
  0%, 40% { transform: none }
  44% { transform: translateY(1.5px) }
  54%, 100% { transform: none }
}
@media (prefers-reduced-motion: reduce) {
  .ps-3d { display: none }
  .ps-ink { animation: ps-fade .6s ease both !important }
  .ps-thud { animation: none !important }
  .ps-under { animation: ps-fade .6s ease reverse both !important }
}
@keyframes ps-drop { 0% { transform: translate(-16px, -28px) rotate(0deg) scale(1.35); opacity: 0 } 60% { transform: rotate(8deg) scale(.96); opacity: 1 } 100% { transform: rotate(6deg) } }
@keyframes ps-fade { from { opacity: 0 } to { opacity: 1 } }
`;

function Inking({
  id,
  on,
  children,
}: {
  id: string;
  on: boolean;
  children: ReactElement<{ id: string; state?: string }>;
}) {
  return (
    <div
      data-stamp={id}
      className={on ? "ps-thud relative" : undefined}
      style={on ? { animation: `ps-thud ${STAMP_MS}ms both` } : undefined}
    >
      {/* the empty spot stays until the hand stamp is down over it */}
      {on && (
        <div
          className="ps-under absolute inset-0"
          style={{ animation: `ps-under ${STAMP_MS}ms both` }}
        >
          {cloneElement(children, {
            id: `${children.props.id}-under`,
            state: "empty",
          })}
        </div>
      )}
      <div
        className={on ? "ps-ink" : undefined}
        style={
          on ? { animation: `ps-ink ${STAMP_MS}ms ease-out both` } : undefined
        }
      >
        {children}
      </div>
    </div>
  );
}

// Light from the front left: a face turned toward it is paler
function shade(angle: number, hue: number, sat: number, light: number) {
  const nx = Math.sin((angle * Math.PI) / 180);
  const ny = Math.cos((angle * Math.PI) / 180);
  const lit = Math.max(0, nx * -0.45 + ny * 0.9);
  return `hsl(${hue} ${sat}% ${light * (0.55 + 0.6 * lit)}%)`;
}

// Wood grain. Round the sides it runs up the handle, in uneven dark and pale
// lines laid out once and slid along strip by strip so it wraps unbroken.
// On the flat tops it is end grain: rings, set off-centre like a real cut.
const GRAIN_SIDE = [
  "repeating-linear-gradient(90deg, rgba(50,22,6,0) 0 1.6px, rgba(50,22,6,0.108) 1.6px 2.2px, rgba(50,22,6,0) 2.2px 4.1px, rgba(50,22,6,0.059) 4.1px 4.6px, rgba(50,22,6,0) 4.6px 7.3px)",
  "repeating-linear-gradient(90deg, rgba(255,225,180,0) 0 5px, rgba(255,225,180,0.054) 5px 6.6px, rgba(255,225,180,0) 6.6px 11.9px)",
  "repeating-linear-gradient(90deg, rgba(50,22,6,0) 0 13px, rgba(50,22,6,0.081) 13px 14.8px, rgba(50,22,6,0) 14.8px 29px)",
].join(", ");
const GRAIN_END = [
  "repeating-radial-gradient(ellipse 120% 100% at 30% 68%, rgba(50,22,6,0) 0 1.8px, rgba(50,22,6,0.077) 2.2px 2.7px, rgba(50,22,6,0) 3.1px 4.4px)",
  "repeating-radial-gradient(ellipse 120% 100% at 30% 68%, rgba(255,225,180,0) 0 5px, rgba(255,225,180,0.036) 5.5px 7px, rgba(255,225,180,0) 7.5px 11px)",
].join(", ");

/** A round post standing up off the page: strips round the side, a disc on top. */
function Cylinder({
  r,
  z,
  h,
  hue,
  sat,
  light,
  top,
  n = 20,
  children,
  texture = GRAIN_SIDE,
}: {
  r: number;
  z: number;
  h: number;
  hue: number;
  sat: number;
  light: number;
  top?: string;
  children?: ReactNode;
  n?: number;
  /** side texture in place of wood grain */
  texture?: string;
}) {
  const s = 2 * r * Math.tan(Math.PI / n) * 1.04;
  const face: CSSProperties = {
    position: "absolute",
    backfaceVisibility: "visible",
  };
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const a = (360 / n) * i;
        return (
          <div
            key={i}
            style={{
              ...face,
              left: -s / 2,
              top: -h / 2,
              width: s,
              height: h,
              background: sat
                ? `${texture}, ${shade(a, hue, sat, light)}`
                : shade(a, hue, sat, light),
              backgroundPosition: `${-i * s}px 0`,
              transform: `translateZ(${z + h / 2}px) rotateZ(${a}deg) translateY(${r}px) rotateX(90deg)`,
            }}
          />
        );
      })}
      <div
        style={{
          ...face,
          left: -r,
          top: -r,
          width: 2 * r,
          height: 2 * r,
          borderRadius: "50%",
          background:
            top ??
            `${GRAIN_END}, radial-gradient(circle at 38% 34%, hsl(${hue} ${sat}% ${light * 1.25}%), hsl(${hue} ${sat}% ${light * 0.85}%))`,
          transform: `translateZ(${z + h}px)`,
        }}
      >
        {children}
      </div>
    </>
  );
}

/**
 * A rectangular wooden block, `w` across and `d` deep, standing `h` tall on
 * `z`: four grained sides lit like the cylinder's strips, and a top.
 */
function Box({
  w,
  d,
  z,
  h,
  hue,
  sat,
  light,
  top,
  children,
  texture = GRAIN_SIDE,
}: {
  w: number;
  d: number;
  z: number;
  h: number;
  hue: number;
  sat: number;
  light: number;
  top?: string;
  children?: ReactNode;
  texture?: string;
}) {
  const face: CSSProperties = {
    position: "absolute",
    backfaceVisibility: "visible",
  };
  // front, left, back, right: [angle, width of the face, distance out]
  const sides: [number, number, number][] = [
    [0, w, d / 2],
    [90, d, w / 2],
    [180, w, d / 2],
    [270, d, w / 2],
  ];
  return (
    <>
      {sides.map(([a, len, out]) => (
        <div
          key={a}
          style={{
            ...face,
            left: -len / 2,
            top: -h / 2,
            width: len,
            height: h,
            background: sat
              ? `${texture}, ${shade(a, hue, sat, light)}`
              : shade(a, hue, sat, light),
            transform: `translateZ(${z + h / 2}px) rotateZ(${a}deg) translateY(${out}px) rotateX(90deg)`,
          }}
        />
      ))}
      <div
        style={{
          ...face,
          left: -w / 2,
          top: -d / 2,
          width: w,
          height: d,
          borderRadius: 3,
          background:
            top ??
            `${GRAIN_SIDE}, linear-gradient(160deg, hsl(${hue} ${sat}% ${light * 1.25}%), hsl(${hue} ${sat}% ${light * 0.85}%))`,
          transform: `translateZ(${z + h}px)`,
        }}
      >
        {children}
      </div>
    </>
  );
}

/**
 * The Myrtle flower burned into the knob: scorched outlines with a charred
 * halo bleeding into the grain, a little uneven, sunk below the surface.
 */
function BurnedFlower() {
  const id = useId().replace(/:/g, "");
  const petals = [0, 72, 144, 216, 288];
  const stamens = [22, 67, 112, 157, 202, 247, 292, 337];
  const shape = (
    <>
      {petals.map((r) => (
        <ellipse
          key={r}
          cx={0}
          cy={-11}
          rx={7}
          ry={11}
          transform={`rotate(${r})`}
        />
      ))}
    </>
  );
  return (
    <svg
      viewBox="-26 -26 52 52"
      className="absolute inset-[6%]"
      style={{ opacity: 0.5, mixBlendMode: "multiply" }}
      aria-hidden
    >
      <defs>
        {/* rough the burn edge so it isn't a clean vector line */}
        <filter id={`${id}r`} x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.9"
            numOctaves="2"
            seed="4"
          />
          <feDisplacementMap in="SourceGraphic" scale="1.4" />
        </filter>
        <filter id={`${id}h`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="1.8" />
        </filter>
      </defs>
      {/* the scorch halo, soaking out into the wood */}
      <g
        fill="none"
        stroke="#4a2410"
        strokeWidth={4.5}
        opacity={0.28}
        filter={`url(#${id}h)`}
      >
        {shape}
        <circle r={4} />
      </g>
      <g filter={`url(#${id}r)`}>
        {/* petals toasted lightly inside, lines burned dark */}
        <g fill="#6b3818" fillOpacity={0.16} stroke="#4a2611" strokeWidth={1.9}>
          {shape}
        </g>
        <g
          stroke="#4a2611"
          strokeWidth={0.9}
          strokeLinecap="round"
          opacity={0.85}
        >
          {stamens.map((r) => (
            <line
              key={r}
              x1={0}
              y1={-5}
              x2={0}
              y2={-14}
              transform={`rotate(${r})`}
            />
          ))}
        </g>
        <g fill="#43210e">
          {stamens.map((r) => (
            <circle
              key={r}
              cx={0}
              cy={-15}
              r={1.3}
              transform={`rotate(${r})`}
            />
          ))}
          <circle r={3.6} />
        </g>
      </g>
      {/* a hairline of light on the lower lip makes the lines sit below the surface */}
      <g
        fill="none"
        stroke="rgba(255,220,180,.25)"
        strokeWidth={0.6}
        transform="translate(0 .7)"
      >
        {shape}
      </g>
    </svg>
  );
}

/** The hand stamp, over the spot it will ink; size is the stamp's width. */
// Brushed pewter for the visa stamper: fine lines drawn one way across the
// metal, pale and dark, and a soft sheen. Warm grey, low contrast.
const BRUSHED = [
  "repeating-linear-gradient(90deg, rgba(255,255,250,0) 0 0.7px, rgba(255,255,250,0.16) 0.7px 1.1px, rgba(255,255,250,0) 1.1px 2.3px, rgba(30,30,28,0.1) 2.3px 2.7px, rgba(30,30,28,0) 2.7px 3.6px)",
].join(", ");
const BRUSHED_TOP = (light: number) =>
  `repeating-linear-gradient(0deg, rgba(255,255,250,0) 0 0.8px, rgba(255,255,250,0.13) 0.8px 1.2px, rgba(30,30,28,0) 1.2px 2.4px, rgba(30,30,28,0.08) 2.4px 2.8px, rgba(30,30,28,0) 2.8px 3.8px), linear-gradient(115deg, hsl(40 6% ${light * 0.9}%), hsl(40 7% ${light * 1.3}%) 42%, hsl(40 6% ${light * 0.95}%) 58%, hsl(40 5% ${light * 0.8}%))`;
const PEWTER = { hue: 40, sat: 6, texture: BRUSHED };

/** The Myrtle flower engraved in the pewter knob: cut lines, a pale lip. */
function EngravedFlower() {
  return (
    <svg viewBox="-26 -26 52 52" className="absolute inset-[8%]">
      <g
        transform="translate(.5 .7)"
        style={
          {
            "--gilt": "transparent",
            "--flower-line": "rgba(255,255,250,.45)",
            "--flower-heart": "rgba(255,255,250,.45)",
          } as CSSProperties
        }
      >
        <Flower detail={false} />
      </g>
      <g
        style={
          {
            "--gilt": "rgba(40,38,34,.12)",
            "--flower-line": "rgba(45,42,38,.75)",
            "--flower-heart": "rgba(45,42,38,.75)",
          } as CSSProperties
        }
      >
        <Flower detail={false} />
      </g>
    </svg>
  );
}

/**
 * The visa stamper: brushed pewter, the way an official desk stamp is metal.
 * A long rubber pad and block, a low rail along the top, a turned neck and a
 * knob with the flower engraved.
 */
function WideBody({ w, d, ink }: { w: number; d: number; ink: string }) {
  const pad = 3;
  const base = d * 0.26;
  const rail = d * 0.14;
  const neck = d * 0.42;
  const k = d * 0.3; // knob radius
  return (
    <>
      <Box w={w} d={d} z={0} h={pad} hue={0} sat={0} light={22} top={ink} />
      <Box
        w={w}
        d={d}
        z={pad}
        h={base}
        {...PEWTER}
        light={54}
        top={BRUSHED_TOP(58)}
      />
      <Box
        w={w * 0.62}
        d={d * 0.42}
        z={pad + base}
        h={rail}
        {...PEWTER}
        light={46}
        top={BRUSHED_TOP(52)}
      />
      <Cylinder
        r={d * 0.11}
        z={pad + base + rail}
        h={neck}
        {...PEWTER}
        light={48}
        n={12}
      />
      <Cylinder
        r={k}
        z={pad + base + rail + neck}
        h={d * 0.2}
        {...PEWTER}
        light={52}
        top={`radial-gradient(circle at 36% 32%, hsl(40 8% 78%), hsl(40 6% 58%) 55%, hsl(40 5% 44%))`}
      >
        <EngravedFlower />
      </Cylinder>
    </>
  );
}

export function HandStamp({
  x,
  y,
  size,
  ink,
  wide,
}: {
  x: number;
  y: number;
  size: number;
  ink: string;
  /** A visa's footprint: a long rectangular block instead of a round one */
  wide?: { w: number; d: number };
}) {
  const w = size;
  const pad = 3;
  const base = w * 0.2;
  const neck = w * 0.34;
  const fw = wide?.w ?? w;
  const fd = wide?.d ?? w;
  // the stamp meets the paper about 40% into its arc (ps-3d)
  useEffect(() => {
    const t = setTimeout(stampPress, STAMP_MS * 0.4);
    return () => clearTimeout(t);
  }, []);
  return (
    <div
      aria-hidden
      className="ps-3d pointer-events-none absolute z-[200]"
      style={{
        left: x - fw / 2,
        top: y - fd / 2,
        width: fw,
        height: fd,
        perspective: 520,
        perspectiveOrigin: "50% 260%",
        animation: `ps-3d-fade ${STAMP_MS}ms both`,
      }}
    >
      <div
        className="absolute left-1/2 top-1/2 rounded-full"
        style={{
          width: fw * 0.95,
          height: fd * 0.95,
          background:
            "radial-gradient(closest-side, rgba(40,25,10,.55), rgba(40,25,10,0))",
          animation: `ps-shadow ${STAMP_MS}ms both`,
        }}
      />
      <div
        className="absolute left-1/2 top-1/2"
        style={{
          transformStyle: "preserve-3d",
          animation: `ps-3d ${STAMP_MS}ms cubic-bezier(.45,.05,.3,1) both`,
        }}
      >
        {wide ? (
          <WideBody w={wide.w} d={wide.d} ink={ink} />
        ) : (
          <>
            {/* rubber, block, collar, neck, knob */}
            <Cylinder
              r={w * 0.47}
              z={0}
              h={pad}
              hue={0}
              sat={0}
              light={22}
              top={ink}
            />
            <Cylinder
              r={w * 0.47}
              z={pad}
              h={base}
              hue={28}
              sat={46}
              light={38}
            />
            <Cylinder
              r={w * 0.2}
              z={pad + base}
              h={4}
              hue={28}
              sat={40}
              light={28}
            />
            <Cylinder
              r={w * 0.085}
              z={pad + base + 4}
              h={neck}
              hue={26}
              sat={40}
              light={34}
              n={12}
            />
            <Cylinder
              r={w * 0.2}
              z={pad + base + 4 + neck}
              h={w * 0.16}
              hue={28}
              sat={48}
              light={40}
            >
              <BurnedFlower />
            </Cylinder>
          </>
        )}
      </div>
    </div>
  );
}

/** The cover's leather on the inside, foil rule and foil type, as a real passport's lining (Rob, 2026-12-12). */
function Lining({
  side,
  children,
}: {
  side: "left" | "right";
  children?: ReactNode;
}) {
  return (
    <Leather side={side}>
      <div
        className="absolute inset-[10px] rounded-[4px] border"
        style={{ borderColor: `${FOIL}66` }}
      />
      <div className="relative h-full" style={{ color: FOIL }}>
        {children}
      </div>
    </Leather>
  );
}

function Endpaper({
  side,
  leather = false,
  children,
}: {
  side: "left" | "right";
  leather?: boolean;
  children?: ReactNode;
}) {
  if (leather)
    return (
      <Lining side={side}>
        <div className="flex h-full items-center justify-center px-8 text-center opacity-90">
          {children}
        </div>
      </Lining>
    );
  return (
    <Paper side={side}>
      <div className="flex h-full items-center justify-center px-8 text-center text-[#8a7b5f]">
        {children}
      </div>
    </Paper>
  );
}

function DonePage({
  done,
  fresh,
  side = "right",
  seal,
}: {
  done: boolean;
  fresh: string | null;
  side?: "left" | "right";
  /** The Scholar seal set on the page after the stamp, in a celebration. */
  seal?: ReactNode;
}) {
  const path = useContext(PathOf);
  return (
    <Paper side={side}>
      {seal && <div className="absolute right-5 bottom-6 z-10">{seal}</div>}
      <div className="flex h-full flex-col items-center justify-center gap-3 px-8 text-center text-[#7a6b4f]">
        {/* both lines hold the same cell, so the page doesn't shift as the
            line changes when the stamp comes down */}
        <p className="grid font-ui text-[0.6rem] uppercase tracking-[0.25em]">
          <span
            className="col-start-1 row-start-1 transition-opacity duration-500"
            style={{ opacity: done ? 0 : 1 }}
            aria-hidden={done}
          >
            When every step is stamped
          </span>
          <span
            className="col-start-1 row-start-1 transition-opacity duration-500"
            style={{ opacity: done ? 1 : 0 }}
            aria-hidden={!done}
          >
            Every step stamped
          </span>
        </p>
        <p
          className="text-[1.2rem] leading-tight text-[#5e5240]"
          style={{ fontFamily: "var(--font-im-fell), Georgia, serif" }}
        >
          {path.name}
        </p>
        <Inking id="done" on={fresh === "done"}>
          <PathStamp
            id="done"
            name={path.name}
            ink={path.ink}
            size={150}
            state={done ? "inked" : "empty"}
          />
        </Inking>
      </div>
    </Paper>
  );
}

/** The blank right-hand page after an even count of arcs (arcsPad). */
function padPage(arcs: Arc[]) {
  return arcsPad(arcs) ? [<Endpaper key="pad" side="right" />] : [];
}

function BackCover() {
  return (
    <Leather side="left">
      <div
        className="absolute inset-[10px] rounded-[4px] border"
        style={{ borderColor: `${FOIL}55` }}
      />
      <div
        className="flex h-full items-end justify-center pb-8 font-ui text-[0.55rem] uppercase tracking-[0.3em]"
        style={{ color: `${FOIL}aa` }}
      >
        myrtlebible.org
      </div>
    </Leather>
  );
}

// ---- the book: each leaf has a front (a right-hand page) and a back (the next left-hand page)

const W = 260;
const H = 370;

// Every step in reading order: each stop, then its side stops
const ORDER = ARCS.flatMap((a, i) =>
  a.stops.flatMap((x) =>
    [x, ...(x.side ?? [])].map((y) => ({ id: y.id, arc: i })),
  ),
);
/** Every road stamp on an arc's page: the visa waits for those. Side stops are never needed, so the visa never waits on them (2026-12-13). */
const pageIds = (a: Arc) => a.stops.map((x) => x.id);
/** What the reader holds at the start: their stamps, the visa of every finished arc, and the path's own stamp once all are in. */
function startOf(arcs: Arc[]) {
  const ids = new Set(
    arcs
      .flatMap((a) => a.stops.flatMap((x) => [x, ...(x.side ?? [])]))
      .filter((x) => x.got)
      .map((x) => x.id),
  );
  const visas = arcs
    .filter((a) => pageIds(a).every((id) => ids.has(id)))
    .map((a) => `visa-${a.n}`);
  const all = visas.length === arcs.length && arcs !== ARCS;
  return new Set([...ids, ...visas, ...(all ? ["done"] : [])]);
}
const START = startOf(ARCS);

/** The plain cover alone at full size (260 by 370), as the home card shows it scaled down: the same drawing as the open passport's, so nothing jumps between them. */
export function PlainCover({
  title,
  look,
  fraction,
  bar,
  foil,
  noBar,
}: {
  title?: string;
  look?: string;
  fraction?: number;
  bar?: { top: number; width: number; height: number };
  foil?: string;
  noBar?: boolean;
} = {}) {
  return (
    <div className="relative h-[370px] w-[260px]">
      <Cover
        arcs={ARCS}
        seal={null}
        fresh={null}
        simple
        title={title}
        look={look}
        fraction={fraction}
        bar={bar}
        foil={foil}
        noBar={noBar}
      />
    </div>
  );
}

export function FlipPassport({
  bare = false,
  openAt = 0,
  openTo,
  title,
  look = "whole-story",
  fraction,
  arcs: given,
  seal,
  page,
  onPage,
}: {
  /** One page at a time (a phone): the page shown, the cover being 0. */
  page?: number;
  /** On one page at a time, turn to a page (a row on the summary opens its arc's). */
  onPage?: (page: number) => void;
  /** A Scholar seal already earned, set on the last page (the shelf's examples). */
  seal?: SealTier;
  /** Another path's passport: its name, look (leather, emblem, border) and share on the cover. */
  title?: string;
  /** Its own parts and stamps (the Whole Story's arcs when left out). */
  arcs?: Arc[];
  look?: string;
  fraction?: number;
  /** Turn to this spread when it changes (the home card's passport opens and closes this way). */
  openTo?: number;
  /** Without the mock's demo buttons (finish a step, path test), as in the home card's modal. */
  bare?: boolean;
  /** The spread to open at: 0 the cover, 2 Arc II on the left. */
  openAt?: number;
} = {}) {
  const base = given ?? ARCS;
  const [got, setGot] = useState<Set<string>>(() => {
    const start = new Set(given ? startOf(given) : START);
    if (seal) start.add("seal");
    return start;
  });
  // Explorer takes no test; in Scholar mode the path test decides the seal,
  // as a book's test does (Rob, 2026-12-11): 80% bronze, 90% silver, every
  // answer gold.
  const [tier, setTier] = useState<SealTier | null>(
    bare ? (seal ?? null) : "gold",
  );
  const [fresh, setFresh] = useState<string | null>(null);
  const [hit, setHit] = useState<{
    x: number;
    y: number;
    size: number;
    ink: string;
    wide?: { w: number; d: number };
  } | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const mark = (x: Stop): Stop => ({
    ...x,
    got: got.has(x.id),
    side: x.side?.map(mark),
  });
  const arcs = base.map((a) => ({ ...a, stops: a.stops.map(mark) }));
  const pages: ReactNode[] = [
    // the seal goes on the last page, never the cover: the cover's
    // diamonds already show the tier (Rob, 2026-12-13)
    <Cover
      key="cover"
      arcs={arcs}
      seal={null}
      fresh={fresh}
      simple={bare}
      title={title}
      look={look}
      fraction={fraction}
    />,
    <InsideCover key="inside" arcs={bare ? arcs : undefined} />,
    ...arcs.map((a, i) => (
      <ArcPage
        key={a.n}
        arc={a}
        index={i}
        side={i % 2 === 0 ? "right" : "left"}
        fresh={fresh}
        visa={got.has(`visa-${a.n}`)}
      />
    )),
    ...padPage(arcs),
    // home card (bare): the stamp's page is the last paper page, and only
    // the inside back cover facing it is leather (Rob, 2026-12-12)
    ...(bare
      ? [
          <DonePage
            key="done"
            done={got.has("done")}
            fresh={fresh}
            side="left"
            seal={
              got.has("seal") && tier ? (
                <RibbonSeal
                  id={`done-seal-${title ?? look}`}
                  label={title ?? "The Whole Story"}
                  tier={tier}
                  size={64}
                />
              ) : undefined
            }
          />,
          <Endpaper key="notes" side="right" leather>
            <p
              className="text-[0.95rem]"
              style={{ fontFamily: "var(--font-im-fell), Georgia, serif" }}
            >
              The story goes on.
            </p>
          </Endpaper>,
        ]
      : [
          <Endpaper key="notes" side="left">
            <p
              className="text-[0.95rem]"
              style={{ fontFamily: "var(--font-im-fell), Georgia, serif" }}
            >
              The story goes on.
            </p>
          </Endpaper>,
          <DonePage
            key="done"
            done={got.has("done")}
            fresh={fresh}
            seal={
              got.has("seal") && tier ? (
                <RibbonSeal
                  id={`done-seal-${title ?? look}`}
                  label={title ?? "The Whole Story"}
                  tier={tier}
                  size={64}
                />
              ) : undefined
            }
          />,
        ]),
    <BackCover key="back" />,
  ];
  const leaves: [ReactNode, ReactNode][] = [];
  for (let i = 0; i < pages.length; i += 2)
    leaves.push([pages[i], pages[i + 1]]);
  const n = leaves.length;

  // one page at a time, the lift turns it (arrows, swipe and keys) and the
  // leaves follow
  const { open, moving, go } = useLeaves(
    n,
    openAt,
    page === undefined ? openTo : leafOf(page),
    page === undefined,
  );

  // Finish the next step: open to its arc's page (arc i is page i + 2), let
  // the page settle, then stamp it. If that was the arc's last stop, its visa
  // is stamped next; if it was the last step of all, the passport turns to
  // the back page and the path's own stamp is pressed, then it closes on the
  // gold cover, and in Scholar mode the wax seal comes down on its ribbon.
  const stampTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const next = ORDER.find((x) => !got.has(x.id));
  const later = (ms: number, f: () => void) =>
    stampTimers.current.push(setTimeout(f, ms));
  /**
   * Turn from leaf `from` to a page and press one thing into it, starting at
   * `at` ms; gives back when it's done and the leaf it left the book at.
   */
  const press = (
    at: number,
    from: number,
    id: string,
    page: number,
    ink: string,
  ) => {
    const to = Math.floor((page + 1) / 2);
    const wait = at + (to === from ? 150 : 900);
    later(at, () => go(to));
    later(wait, () => {
      const spot = stage.current?.querySelector(`[data-stamp="${id}"]`);
      const box = stage.current?.getBoundingClientRect();
      const r = spot?.getBoundingClientRect();
      if (r && box)
        setHit({
          x: r.left - box.left + r.width / 2,
          y: r.top - box.top + r.height / 2,
          size: Math.min(r.width, r.height * 1.5),
          ink,
          // a visa gets the long stamper, a little bigger than its print
          ...(id.startsWith("visa-")
            ? { wide: { w: r.width + 8, d: r.height + 8 } }
            : {}),
        });
      setFresh(id);
      setGot((g) => new Set(g).add(id));
    });
    later(wait + STAMP_MS + 50, () => {
      setFresh(null);
      setHit(null);
    });
    return { t: wait + STAMP_MS + 250, leaf: to };
  };
  const [busy, setBusy] = useState(false);
  const finish = () => {
    if (!next || busy) return;
    const arc = ARCS[next.arc];
    const done = new Set(got).add(next.id);
    let p = press(0, open, next.id, next.arc + 2, arc.ink);
    if (pageIds(arc).every((id) => done.has(id)) && !got.has(`visa-${arc.n}`))
      p = press(p.t, p.leaf, `visa-${arc.n}`, next.arc + 2, arc.ink);
    let t = p.t;
    if (ORDER.every((x) => done.has(x.id))) {
      t = press(t, p.leaf, "done", ARCS.length + 3, INK.green).t;
      later(t + 400, () => go(0));
      t += 1300;
      if (tier) {
        later(t, () => {
          setFresh("seal");
          setGot((g) => new Set(g).add("seal"));
        });
        later(t + 900, () => setFresh(null));
        t += 900;
      }
    }
    setBusy(true);
    later(t, () => setBusy(false));
  };
  useEffect(() => () => stampTimers.current.forEach(clearTimeout), []);

  return (
    <PathOf.Provider
      value={{
        name: title ?? "The Whole Story",
        ink: base[0]?.ink ?? INK.green,
      }}
    >
      <ToneOf.Provider value={TONES[look] ?? TONES["whole-story"]}>
        <div className="flex flex-col items-center gap-4">
          <style>{STAMPING}</style>
          {!bare && (
            <>
              <div className="flex flex-wrap items-center justify-center gap-2 font-ui text-sm">
                <button
                  type="button"
                  onClick={finish}
                  disabled={!next || busy}
                  className="rounded-full bg-[#2f4a35] px-4 py-1.5 text-[#f6eedd] disabled:opacity-40"
                >
                  {next ? "Finish the next step" : "Every step stamped"}
                </button>
                <button
                  type="button"
                  disabled={busy || !next}
                  onClick={() => {
                    const rest = ORDER.filter((x) => !got.has(x.id)).slice(
                      0,
                      -1,
                    );
                    const g = new Set(got);
                    for (const x of rest) g.add(x.id);
                    for (const a of ARCS)
                      if (pageIds(a).every((id) => g.has(id)))
                        g.add(`visa-${a.n}`);
                    setGot(g);
                  }}
                  className="rounded-full border border-rule px-3 py-1.5 text-ink-muted disabled:opacity-40"
                >
                  Skip to the last step
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGot(START);
                    go(0);
                  }}
                  className="rounded-full border border-rule px-3 py-1.5 text-ink-muted"
                >
                  Reset
                </button>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-1.5 font-ui text-xs text-ink-muted">
                <span className="mr-1">Path test:</span>
                {(
                  [
                    [null, "Explorer, no seal"],
                    ["bronze", "Scholar 80%+"],
                    ["silver", "Scholar 90%+"],
                    ["gold", "Scholar 100%"],
                  ] as const
                ).map(([t, name]) => (
                  <button
                    key={name}
                    type="button"
                    disabled={busy}
                    onClick={() => setTier(t)}
                    className={`rounded-full border px-2.5 py-1 ${tier === t ? "border-ink bg-ink text-paper" : "border-rule"}`}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </>
          )}
          <div ref={stage} className="relative">
            {hit && <HandStamp {...hit} />}
            <ToArc.Provider
              value={onPage ? (i: number) => onPage(i + 2) : null}
            >
              <Leaves
                leaves={leaves}
                open={open}
                moving={moving}
                go={go}
                bare={bare}
                page={page}
              />
            </ToArc.Provider>
          </div>
          {!bare && <LeafNav open={open} n={n} go={go} />}
        </div>
      </ToneOf.Provider>
    </PathOf.Provider>
  );
}

/**
 * The turning of a book's leaves, shared by the passports and the books of
 * the Bible on My Journey (Rob, 2026-12-12): which leaf it is open at, the
 * one turning, and the arrow keys. `keys` false leaves the arrows alone, for
 * a celebration that turns the leaves itself (Rob: no turning by the reader
 * during one).
 */
export function useLeaves(n: number, openAt = 0, openTo?: number, keys = true) {
  const [open, setOpen] = useState(openAt); // leaves turned
  const [moving, setMoving] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // The leaf the book is open at, readable from timers set before a re-render
  const openRef = useRef(openAt);
  const go = useCallback(
    (to: number) => {
      const from = openRef.current;
      const next = Math.max(0, Math.min(n, to));
      if (next === from) return;
      openRef.current = next;
      pageTurn(Math.abs(next - from));
      setMoving(next > from ? from : next);
      setOpen(next);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setMoving(null), 750);
    },
    [n],
  );
  useEffect(() => {
    if (openTo !== undefined) go(openTo);
  }, [openTo, go]);

  useEffect(() => {
    if (!keys) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(open + 1);
      if (e.key === "ArrowLeft") go(open - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, open, keys]);
  return { open, moving, go };
}

/**
 * When a turning leaf is edge-on: the turn runs .7s on cubic-bezier(.3,.1,.25,1),
 * which is at its half (90 degrees) after about .22s. A face's visibility flips
 * then, not later: at .35s the leaf was drawn by neither face for about a
 * tenth of a second, and the book (the cover, at its opening) blinked out
 * mid-turn (opening-book-phone).
 */
export const LEAF_TURN_S = 0.7;
export const LEAF_EASE = [0.3, 0.1, 0.25, 1] as const;
/** Seconds into the turn at which a face's visibility flips (test: it is the edge-on moment). */
export const EDGE_ON_S = 0.22;
const EDGE_ON = `visibility 0s linear ${EDGE_ON_S}s`;

/** The leaves themselves: each a right-hand page on its front and the next left-hand page on its back. */
export function Leaves({
  leaves,
  open,
  moving,
  go,
  bare = false,
  w = W,
  h = H,
  page,
}: {
  leaves: [ReactNode, ReactNode][];
  open: number;
  moving: number | null;
  go: (to: number) => void;
  bare?: boolean;
  w?: number;
  h?: number;
  /** One page at a time, on a phone (passport-fits-phone): the page to
   * show, counted from the cover as 0. The spread is the same; a window one
   * page wide slides over it, and the leaves are not buttons (the reader
   * turns by swipe and arrows). */
  page?: number;
}) {
  const n = leaves.length;
  // Closed, the cover sits centred; open, the spread; at the end, the back cover centred.
  const shift = open === 0 ? -w / 2 : open === n ? w / 2 : 0;
  const single = page !== undefined;
  // the window over the spread: the left page, the right one, or a cover
  // already centred by the shift
  const view = !single
    ? 0
    : open === 0 || open === n
      ? -w / 2
      : page % 2 === 1
        ? 0
        : -w;
  return (
    <>
      {/* a turning leaf leans out past the page's height: the scroller
            would clip it, so the home card's passport has none, and the
            mock's leaves it room above and below (Rob, 2026-12-12) */}
      <div
        className={
          single
            ? // square at the spine: an odd page is a left one
              cn(
                "overflow-hidden",
                page % 2 === 1 ? "rounded-l-sm" : "rounded-r-sm",
              )
            : bare
              ? ""
              : "-my-10 overflow-x-auto py-10"
        }
        style={single ? { width: w, height: h } : undefined}
      >
        <div
          style={{ width: w * 2, height: h, perspective: 2000 }}
          className="relative"
        >
          <div
            className="absolute inset-0"
            style={{
              transform: `translateX(${shift + view}px)`,
              transition: "transform .7s ease",
              transformStyle: "preserve-3d",
            }}
          >
            {leaves.map(([front, back], i) => {
              const turned = i < open;
              return (
                <div
                  key={i}
                  className="absolute top-0"
                  style={{
                    left: w,
                    width: w,
                    height: h,
                    transformOrigin: "left center",
                    transformStyle: "preserve-3d",
                    transform: `rotateY(${turned ? -180 : 0}deg)`,
                    transition: `transform ${LEAF_TURN_S}s cubic-bezier(${LEAF_EASE.join(",")})`,
                    zIndex: moving === i ? 100 : turned ? i + 1 : n - i,
                  }}
                >
                  <Face
                    single={single}
                    label="Turn the page"
                    onClick={() => go(i + 1)}
                    style={{
                      backfaceVisibility: "hidden",
                      visibility: turned ? "hidden" : "visible",
                      // WebKit stops culling back faces under the phone's
                      // clipping window, so each face also hides once it has
                      // turned away: halfway through the turn, edge-on
                      transition: EDGE_ON,
                    }}
                  >
                    {front}
                    {/* turning away from the light: the free edge darkens as it lifts */}
                    <span
                      aria-hidden
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          "linear-gradient(to right, rgba(60,40,10,.04), rgba(60,40,10,.32))",
                        opacity: turned ? 1 : 0,
                        transition: `opacity ${LEAF_TURN_S}s cubic-bezier(${LEAF_EASE.join(",")})`,
                      }}
                    />
                  </Face>
                  <Face
                    single={single}
                    label="Turn back"
                    onClick={() => go(i)}
                    style={{
                      backfaceVisibility: "hidden",
                      transform: "rotateY(180deg)",
                      visibility: turned ? "visible" : "hidden",
                      transition: EDGE_ON,
                    }}
                  >
                    {back}
                    {/* and lightens again as it lands */}
                    <span
                      aria-hidden
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          "linear-gradient(to left, rgba(60,40,10,.04), rgba(60,40,10,.32))",
                        opacity: turned ? 0 : 1,
                        transition: `opacity ${LEAF_TURN_S}s cubic-bezier(${LEAF_EASE.join(",")})`,
                      }}
                    />
                  </Face>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}

/** One face of a leaf: a button that turns it, or on a phone's single page a plain page (turned by swipe and arrows instead). */
function Face({
  single,
  label,
  onClick,
  style,
  children,
}: {
  single: boolean;
  label: string;
  onClick: () => void;
  style: CSSProperties;
  children: ReactNode;
}) {
  if (single)
    return (
      <div className="absolute inset-0 text-left" style={style}>
        {children}
      </div>
    );
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="absolute inset-0 cursor-pointer text-left"
      style={style}
    >
      {children}
    </button>
  );
}

/** Back and Turn under the book, with where it is open. */
export function LeafNav({
  open,
  n,
  go,
  onDark = false,
}: {
  open: number;
  n: number;
  go: (to: number) => void;
  /** Over a dimmed page, as when a book is lifted: cream pills, light label. */
  onDark?: boolean;
}) {
  const pill = onDark
    ? "flex items-center gap-1 rounded-full bg-[#f6eedd] px-3 py-1 text-[#2f2a20] shadow disabled:opacity-35"
    : "flex items-center gap-1 rounded-full border border-rule px-3 py-1 disabled:opacity-40";
  return (
    <div
      className={cn(
        "flex items-center gap-3 font-ui text-sm",
        onDark ? "text-[#f6eedd]" : "text-ink-muted",
      )}
    >
      <button
        type="button"
        onClick={() => go(open - 1)}
        disabled={open === 0}
        className={pill}
      >
        <ArrowLeft aria-hidden className="size-4" /> Back
      </button>
      <span className="tabular-nums">
        {open === 0
          ? "Cover"
          : open === n
            ? "Back cover"
            : `Pages ${open * 2 - 1}–${open * 2}`}
      </span>
      <button
        type="button"
        onClick={() => go(open + 1)}
        disabled={open === n}
        className={pill}
      >
        Turn <ArrowRight aria-hidden className="size-4" />
      </button>
    </div>
  );
}

/** The leaf a walked passport is open at to show its last page, the path's own stamp. */
export const finishLeaf = (arcs: Arc[]) => Math.ceil((arcs.length + 3) / 2);

/**
 * A walked passport, every step stamped, for its celebration (Rob,
 * 2026-12-12): the cover the caller draws (its metal and bar change at the
 * end), the inside cover, every part's page with its stamps and visa, the
 * closing endpaper and the last page, where the path's own stamp goes.
 * Turned by `open`, one leaf at a time to flip through it.
 */
export function PassportFinish({
  title,
  look,
  arcs,
  open: openTo,
  cover,
  stamped,
  fresh,
  seal,
  sealDrop,
  page,
}: {
  /** On a phone, the one page shown, open there from the start. */
  page?: number;
  title: string;
  look: string;
  /** Its parts, every stop stamped. */
  arcs: Arc[];
  open: number;
  cover: ReactNode;
  /** The path's own stamp is on the last page. */
  stamped: boolean;
  /** It is being pressed in now. */
  fresh: boolean;
  /** The Scholar seal set on the page after it. */
  seal?: SealTier | null;
  /** The seal is coming down now. */
  sealDrop?: boolean;
}) {
  // the pad keeps the last page on the right for any count of arcs
  const pages: ReactNode[] = [
    cover,
    <InsideCover key="inside" arcs={arcs} />,
    ...arcs.map((a, i) => (
      <ArcPage
        key={a.n}
        arc={a}
        index={i}
        side={i % 2 === 0 ? "right" : "left"}
        fresh={null}
        visa
      />
    )),
    ...padPage(arcs),
    <Endpaper key="notes" side="left">
      <p
        className="text-[0.95rem]"
        style={{ fontFamily: "var(--font-im-fell), Georgia, serif" }}
      >
        The story goes on.
      </p>
    </Endpaper>,
    <DonePage
      key="done"
      done={stamped}
      fresh={fresh ? "done" : null}
      seal={
        seal && (
          <div
            style={{
              animation: sealDrop
                ? "ps-drop .7s cubic-bezier(.3,.1,.3,1) both"
                : undefined,
              transform: "rotate(6deg)",
            }}
          >
            <RibbonSeal id="finish-seal" label={title} tier={seal} size={64} />
          </div>
        )
      }
    />,
    <BackCover key="back" />,
  ];
  const leaves: [ReactNode, ReactNode][] = [];
  for (let i = 0; i < pages.length; i += 2)
    leaves.push([pages[i], pages[i + 1]]);
  const { open, moving, go } = useLeaves(
    leaves.length,
    page === undefined ? 0 : leafOf(page),
    page === undefined ? openTo : leafOf(page),
    false,
  );
  return (
    <PathOf.Provider value={{ name: title, ink: INK.green }}>
      <ToneOf.Provider value={TONES[look] ?? TONES["whole-story"]}>
        <div className="pointer-events-none">
          <Leaves
            leaves={leaves}
            open={open}
            moving={moving}
            go={go}
            bare
            page={page}
          />
        </div>
      </ToneOf.Provider>
    </PathOf.Provider>
  );
}

/**
 * A path's passport at one step's stamp (Rob, 2026-12-13: "a per stamp
 * celebration as well, it just stamps and closes"): its pages as the reader
 * has them, open at `open`, with `fresh` (a stop or an arc's visa) being
 * pressed in now. The stamps already got are inked, as in the reader's own.
 */
export function PassportStep({
  title,
  look,
  arcs,
  open: openTo,
  cover,
  fresh,
  visas,
  page,
}: {
  /** On a phone, the one page shown, open there from the start. */
  page?: number;
  title: string;
  look: string;
  arcs: Arc[];
  open: number;
  cover: ReactNode;
  fresh: string | null;
  /** The arcs (by n) whose visa is stamped. */
  visas: Set<string>;
}) {
  const pages: ReactNode[] = [
    cover,
    <InsideCover key="inside" arcs={arcs} />,
    ...arcs.map((a, i) => (
      <ArcPage
        key={a.n}
        arc={a}
        index={i}
        side={i % 2 === 0 ? "right" : "left"}
        fresh={fresh}
        visa={visas.has(a.n)}
      />
    )),
    ...padPage(arcs),
    <Endpaper key="notes" side="left">
      <p
        className="text-[0.95rem]"
        style={{ fontFamily: "var(--font-im-fell), Georgia, serif" }}
      >
        The story goes on.
      </p>
    </Endpaper>,
    <DonePage key="done" done={false} fresh={null} />,
    <BackCover key="back" />,
  ];
  const leaves: [ReactNode, ReactNode][] = [];
  for (let i = 0; i < pages.length; i += 2)
    leaves.push([pages[i], pages[i + 1]]);
  const { open, moving, go } = useLeaves(
    leaves.length,
    page === undefined ? 0 : leafOf(page),
    page === undefined ? openTo : leafOf(page),
    false,
  );
  return (
    <PathOf.Provider value={{ name: title, ink: arcs[0]?.ink ?? INK.green }}>
      <ToneOf.Provider value={TONES[look] ?? TONES["whole-story"]}>
        <div className="pointer-events-none">
          <Leaves
            leaves={leaves}
            open={open}
            moving={moving}
            go={go}
            bare
            page={page}
          />
        </div>
      </ToneOf.Provider>
    </PathOf.Provider>
  );
}

export { Paper, W as LEAF_W, H as LEAF_H };
