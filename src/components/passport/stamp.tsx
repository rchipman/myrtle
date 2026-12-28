import type { ReactNode } from "react";
import { METAL } from "@/lib/tiers";
import { GILT_LIGHT, INK, PAPER, PLAIN_INK } from "./ink";

/**
 * Mock (Rob, 2026-12-11): every path gets a passport, every step its own
 * stamp. Frames come from the book stamp and seals: circles plain, dashed and
 * many-lined, diamonds and squares, each with the place and the date and a
 * simple line drawing. Claude draws first; if the drawings don't work, Gemini
 * tries. A place on more than one path shares its drawing. Dev only.
 */

// ---- the line drawings: a 64 by 64 box, strokes only (fills only to hide what's behind)

type Drawing = (paper: string) => ReactNode;

export const DRAWINGS: Record<string, Drawing> = {
  eden: () => (
    <>
      <path d="M22 34 C14 34 12 24 19 21 C18 13 28 9 33 14 C37 8 48 11 47 19 C54 21 53 33 45 33 Z" />
      <path d="M30 33 V50 M35 33 V50 M32.5 33 V27 M32.5 30 L28 26 M32.5 29 L37 25" />
      <circle cx="24" cy="26" r="1.6" fill="currentColor" />
      <circle cx="42" cy="23" r="1.6" fill="currentColor" />
      <circle cx="38" cy="29" r="1.6" fill="currentColor" />
      <path d="M14 50 Q32 47 50 50" />
      <path d="M10 55 Q15 52 20 55 T30 55 T40 55 T50 55" />
      <path d="M16 59.5 Q21 56.5 26 59.5 T36 59.5 T46 59.5" />
    </>
  ),
  babel: () => (
    <>
      <path d="M8 54 H56" />
      <path d="M13 54 V46 H51 V54 M18 46 V38 H46 V46 M23 38 V30 H41 V38 M27 30 V23 H37 V30" />
      <path d="M30 54 L31 30 M34 54 L33 30" />
      <path d="M17 50 H22 M42 50 H47 M22 42 H26 M38 42 H42" />
      <path d="M29.5 23 L30.5 19 M34.5 23 L33.5 18" />
      <path d="M43 15 q2.5 -4.5 7 -1.5 q4.5 -1.5 5.5 3 H43 Z" />
    </>
  ),
  moriah: () => (
    <>
      <path d="M6 55 L24 30 L30 37 L36 28 L58 55" />
      <path d="M31 28 H41 V21 H31 Z M31 24.5 H41 M36 21 V24.5" />
      <path d="M36 19 C33 15 35 12 36 8 C38 12 40 15 36 19 Z" />
      <path d="M42 48 q3 -5 6 0 q3 -5 6 0" />
      <path d="M47 43 a3 3 0 1 1 3.5 3" />
    </>
  ),
  peniel: () => (
    <>
      <path d="M22 39 A10 10 0 0 1 42 39" />
      <path d="M19.8 35.6 L15.1 33.8 M23.6 30 L20.4 26.2 M32 27 V22 M40.4 30 L43.6 26.2 M44.2 35.6 L48.9 33.8" />
      <path d="M6 43 Q18 36 30 41 Q42 36 58 42" />
      <path d="M8 50 Q14 47 20 50 T32 50 T44 50 T56 50" />
      <path d="M12 55.5 Q18 52.5 24 55.5 T36 55.5 T48 55.5" />
    </>
  ),
  egypt: () => (
    <>
      <path d="M7 51 L21 30 L35 51 Z M21 30 L25 51" />
      <path d="M46 40 L40 21 M46 40 L44 19 M46 40 L48 19 M46 40 L52 21 M46 40 L42 51 M46 40 L46 52 M46 40 L50 51" />
      <path d="M42.5 40 H49.5" />
      <path d="M40 21 l-1.2 -4 M44 19 v-4.2 M48 19 v-4.2 M52 21 l1.2 -4" />
      <path d="M6 57 Q12 54 18 57 T30 57 T42 57 T56 57" />
    </>
  ),
  // the bronze snake on its pole, the tents below
  serpentpole: () => (
    <>
      <path d="M32 58 V51 M32 44 V38 M32 31 V25 M32 18 V6 M22 10 H42" />
      <path d="M41 53 C34 55 22 53 22 47 C22 40 42 43 42 36 C42 29 22 32 22 25 C22 18 36 22 41 18 C45 15 43 10 39 13" />
      <path d="M4 58 H60 M6 58 L13 46 L20 58 M44 58 L51 46 L58 58" />
    </>
  ),
  // the snake in pieces under Hezekiah's hammer
  brokenserpent: () => (
    <>
      <path d="M4 55 H60" />
      <path d="M8 49 C8 42 17 42 17 48 M23 50 C25 42 34 43 33 50 M40 47 C42 40 51 41 50 48 C50 52 55 52 57 48" />
      <path d="M20 36 L23 40 M46 35 L43 39" />
      <path d="M20 12 L28 6 L42 24 L34 30 Z M34 14 L56 3 M37 18 L58 7 M56 3 L58 7" />
    </>
  ),
  // a desert snake raised to bite, as Paul remembers it
  desertsnakes: () => (
    <>
      <path d="M4 57 H60 M40 30 Q50 24 60 29 M47 12 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0" />
      <path d="M52 51 C46 55 14 56 11 50 C9 44 44 47 44 41 C44 35 17 40 17 33 C17 27 31 30 31 23 C31 19 28 18 27 15" />
      <path d="M27 15 C22 17 15 15 14 11 C15 7 25 5 29 10 C30 12 29 14 27 15 Z M14 11 L8 11 M8 11 L5 8 M8 11 L5 14 M21 10 h.5" />
    </>
  ),
  // two men talking by a lamp, the moon outside
  lamptalk: () => (
    <>
      <path d="M33 5 a8 8 0 1 0 7 12 a7 7 0 0 1 -7 -12 Z" />
      <circle cx="15" cy="27" r="4.5" />
      <circle cx="47" cy="29" r="4.5" />
      <path d="M6 57 C6 43 9 35 15 35 C21 35 23 42 23 49 M39 49 C39 42 42 37 47 37 C54 37 57 45 57 57" />
      <path d="M22 49 H40 M31 49 V57 M4 57 H60 M26 44 H36 L34 48 H28 Z" />
      <path d="M31 41 C28 38 30 35 31 32 C32 35 34 38 31 41 Z" />
    </>
  ),
  // a kernel in the ground, a stalk of wheat, a cross on the hill
  wheatcross: () => (
    <>
      <path d="M4 46 C14 42 22 44 30 45 C38 38 52 38 60 44" />
      <path d="M47 39 V9 M37 18 H57" />
      <path d="M17 54 a4 2.6 0 1 0 8 0 a4 2.6 0 1 0 -8 0 M21 51 V16" />
      <path d="M21 22 C16 21 15 17 16 14 C20 15 21 18 21 22 C26 21 27 17 26 14 C22 15 21 18 21 22 M21 31 C16 30 15 26 16 23 C20 24 21 27 21 31 C26 30 27 26 26 23 C22 24 21 27 21 31" />
      <path d="M21 16 V8" />
    </>
  ),
  // the well in Midian, its rope and jar
  well: () => (
    <>
      <path d="M10 56 V42 M54 56 V42 M6 56 H58 M10 42 a22 6 0 0 1 44 0 a22 6 0 0 1 -44 0 Z" />
      <path d="M10 49 Q32 58 54 49 M22 53 V47 M42 53 V47 M32 56 V51" />
      <path d="M16 40 V12 M48 40 V12 M12 12 H52 M32 12 V24" />
      <path d="M28 24 H36 L38 34 Q32 38 26 34 Z" />
    </>
  ),
  // Moses seated on the hill, a friend holding up each arm
  raisedarms: () => (
    <>
      <path d="M4 58 C16 50 48 50 60 58" />
      <circle cx="32" cy="19" r="4.5" />
      <path d="M26 50 L28 27 H36 L38 50 Z M28 28 L18 14 M36 28 L46 14" />
      <circle cx="13" cy="27" r="3.5" />
      <path d="M9 52 L11 33 H16 L18 52 M15 33 L20 18" />
      <circle cx="51" cy="27" r="3.5" />
      <path d="M46 52 L48 33 H53 L55 52 M49 33 L44 18" />
      <path d="M46 14 L50 5" />
    </>
  ),
  // the open book, one line of it blotted
  blottedbook: () => (
    <>
      <path d="M32 18 C26 12 14 12 6 15 V51 C14 48 26 48 32 54 C38 48 50 48 58 51 V15 C50 12 38 12 32 18 Z M32 18 V54" />
      <path d="M12 23 Q19 21 26 24 M12 30 Q19 28 26 31 M12 37 Q19 35 26 38 M12 44 Q19 42 26 45" />
      <path d="M38 24 Q45 21 52 23 M38 45 Q45 42 52 44" />
      <path d="M39 34 C38 29 44 30 46 29 C51 28 53 32 50 34 C53 38 47 39 45 38 C41 40 38 38 39 34 Z M42 34 H49" />
    </>
  ),
  // the cleft in the rock, and glory going by
  cleft: () => (
    <>
      <path d="M5 57 L9 36 L15 30 L17 17 L27 9 L31 22 L28 34 L31 57 M37 57 L35 40 L38 30 L36 18 L44 13 L50 27 L56 34 L60 57 Z M5 57 H37" />
      <circle cx="33.5" cy="44" r="2" />
      <path d="M12 44 L18 40 M46 40 L52 46 M20 24 L25 28" />
      <path d="M34 4 V9 M44 5 L42 9 M53 10 L49 14 M58 19 L53 21" />
    </>
  ),
  // the tent of meeting, the pillar of cloud at its door
  tentcloud: () => (
    <>
      <path d="M3 57 H61 M5 57 L20 28 L35 57 M20 28 V22 M20 36 L14 57 M20 36 L26 57" />
      <path d="M43 57 C38 53 41 48 40 44 C36 40 39 35 40 32 C34 29 35 21 40 20 C39 12 47 8 51 13 C58 11 61 19 57 23 C61 28 58 33 55 34 C58 39 55 44 55 48 C57 52 55 56 52 57" />
      <path d="M45 22 q3 -3 6 0 M45 33 q3 -3 6 0 M45 44 q3 -3 6 0" />
    </>
  ),
  // the rock at Kadesh, struck twice
  struckrock: () => (
    <>
      <path d="M8 56 L12 38 L20 32 L24 20 L36 17 L44 28 L52 34 L56 56" />
      <path d="M31 33 C28 40 34 44 30 50 C28 54 24 56 20 58 M36 33 C34 40 40 44 37 50 C37 54 41 56 45 58" />
      <path d="M31 33 L34 29 L36 33 M4 58 H14 M50 58 H60" />
      <path d="M58 6 L38 25 M27 10 L30 14 M35 7 V12 M20 15 L24 17" />
    </>
  ),
  // the summit of Nebo, a staff set down, the land beyond
  nebo: () => (
    <>
      <path d="M4 57 L16 38 L24 31 L34 31 L42 42 L48 57" />
      <path d="M29 31 V14 C29 8 37 8 37 13 C37 16 33 16 33 13" />
      <path d="M42 33 L47 25 L51 30 L56 22 L61 31 M44 38 H61" />
      <path d="M46 43 q3.5 -3 7 0 t7 0 M48 48 q3 -3 6 0 t6 0 M4 57 H60" />
    </>
  ),
  // three on the mountain, the middle one shining
  threeshining: () => (
    <>
      <path d="M4 58 L18 44 H46 L60 58" />
      <circle cx="32" cy="18" r="4" />
      <path d="M27 44 L29 25 H35 L37 44" />
      <circle cx="18" cy="24" r="3.2" />
      <path d="M13.5 44 L15.5 30 H20.5 L22.5 44 M46 24 m-3.2 0 a3.2 3.2 0 1 0 6.4 0 a3.2 3.2 0 1 0 -6.4 0" />
      <path d="M41.5 44 L43.5 30 H48.5 L50.5 44" />
      <path d="M32 9 V4 M25 12 L21 7 M39 12 L43 7 M24 18 H20 M40 18 H44" />
    </>
  ),
  // the first tablets, in pieces at the foot of the mountain
  brokentablets: () => (
    <>
      <path d="M4 28 L18 9 L26 18 L36 5 L60 28" />
      <path d="M8 55 V41 a7 7 0 0 1 14 0 L18 46 L22 50 V55 Z M27 55 L25 48 L31 45 L36 50 L42 47 V55 Z" />
      <path d="M28 40 L32 33 a7 7 0 0 1 12 6 L39 43 L35 38 Z M47 55 L49 45 L57 48 L58 55 Z" />
      <path d="M12 41 H17 M12 45 H15 M34 36 L39 39 M51 50 H55 M4 59 H60" />
    </>
  ),
  // a new tablet, half lettered, with the mallet and chisel
  chisel: () => (
    <>
      <path d="M8 57 V23 a11 11 0 0 1 22 0 V57 Z M4 57 H60" />
      <path d="M13 24 H25 M13 31 H25 M13 38 H20" />
      <path d="M26 42 L30 41 L45 26 L42 23 L27 38 Z M41 27 L44 30" />
      <path d="M40 17 L47 10 L57 20 L50 27 Z M52 15 L59 8" />
    </>
  ),
  // the ark with its lid lifted, the two tablets inside
  openark: () => (
    <>
      <path d="M12 54 V34 H52 V54 Z M12 40 H52 M4 48 H12 M52 48 H60 M16 54 V58 M48 54 V58" />
      <path d="M20 34 V24 a5.5 5.5 0 0 1 11 0 V34 M33 34 V24 a5.5 5.5 0 0 1 11 0 V34" />
      <path d="M23 25 H28 M23 29 H28 M36 25 H41 M36 29 H41" />
      <path d="M10 12 H54 V8 H10 Z M25 8 C25 4 20 3 17 4 M39 8 C39 4 44 3 47 4" />
    </>
  ),
  // the doorway of a house, the words fixed to its post
  doorpost: () => (
    <>
      <path d="M4 58 H60 M12 58 V12 H52 V58 M20 58 V20 H44 V58 M8 12 V6 H56 V12 Z" />
      <path d="M46 28 L50 26 V38 L46 40 Z" />
      <path d="M20 58 L34 54 V25 L20 20 M31 40 h0.1" />
    </>
  ),
  // a heart with lines of writing
  writtenheart: () => (
    <>
      <path d="M32 56 C10 40 6 30 8 21 C10 10 26 8 32 20 C38 8 54 10 56 21 C58 30 54 40 32 56 Z" />
      <path d="M17 25 H27 M37 25 H47 M17 32 H47 M22 39 H42 M28 46 H36" />
    </>
  ),
  // a scroll open at its smallest letter, the yod
  yod: () => (
    <>
      <path d="M14 12 V52 M50 12 V52 M14 14 H50 M14 50 H50" />
      <path d="M14 8 a4 4 0 0 0 -4 4 V52 a4 4 0 0 0 8 0 V12 a4 4 0 0 0 -4 -4 Z M50 8 a4 4 0 0 0 -4 4 V52 a4 4 0 0 0 8 0 V12 a4 4 0 0 0 -4 -4 Z" />
      <path d="M28 24 C31 26 35 25 37 27 C38 31 36 35 32 38 C34 34 34 31 32 30 C29 30 27 28 28 24 Z" />
      <path d="M23 44 H41" />
    </>
  ),
  // domed granaries on the Nile, an ear of wheat between them
  granary: () => (
    <>
      <path d="M4 56 H60 M6 56 V34 C6 23 26 23 26 34 V56 M38 56 V34 C38 23 58 23 58 34 V56" />
      <path d="M13 56 V46 H19 V56 M45 56 V46 H51 V56 M12 34 H20 M44 34 H52" />
      <path d="M32 56 V14 M32 22 C27 21 26 17 27 14 C31 15 32 18 32 22 M32 22 C37 21 38 17 37 14 C33 15 32 18 32 22 M32 31 C27 30 26 26 27 23 C31 24 32 27 32 31 M32 31 C37 30 38 26 37 23 C33 24 32 27 32 31 M32 14 C30 11 30 8 32 5 C34 8 34 11 32 14" />
    </>
  ),
  // mud bricks stacked for the store cities, the mould beside them
  bricks: () => (
    <>
      <path d="M4 56 H60 M8 56 V46 H56 V56 M24 46 V56 M40 46 V56" />
      <path d="M16 46 V36 H48 V46 M32 36 V46 M24 36 V26 H40 V36" />
      <path d="M8 12 H28 V20 H8 Z M4 12 H8 M28 12 H32 M11 15 H25" />
      <path d="M48 28 V10 M44 10 H52 M48 28 C45 28 44 30 44 32 H52 C52 30 51 28 48 28" />
    </>
  ),
  // the marked doorway, under the Passover moon
  markeddoor: () => (
    <>
      <path d="M4 58 H60 M14 58 V24 H50 V58 M10 24 V17 H54 V24 Z M22 58 V31 H42 V58" />
      <path d="M28 18 V22 M32 18 V23 M36 18 V22 M18 34 V42 M18 46 V48 M46 34 V42 M46 46 V48" />
      <path d="M32 3 a5 5 0 1 0 0.1 0 Z M37 45 h0.1" />
    </>
  ),
  // Solomon's gold shields, and the wheel of a chariot from Egypt
  shields: () => (
    <>
      <path d="M8 42 V20 C8 3 34 3 34 20 V26 M8 42 H28 M13 37 V20 C13 10 29 10 29 20 V30 M13 37 H27" />
      <path d="M21 21 a4 4 0 1 0 0.1 0 Z" />
      <path d="M45 29 a14 14 0 1 0 0.1 0 Z M45 40 a3 3 0 1 0 0.1 0 Z M45 29 V40 M45 46 V57 M31 43 H42 M48 43 H59" />
    </>
  ),
  // the staff of reed, splintered, over the river
  brokenreed: () => (
    <>
      <path d="M28 52 V33 L25 28 M33 52 V31 L36 27 M28 42 H33 M28 33 L30.5 29 L33 31" />
      <path d="M37 25 L52 9 M40 28 L55 12 M52 9 C54 7 57 9 55 12 M44 18 L47 21" />
      <path d="M14 52 V24 M14 24 C10 20 10 13 14 9 C18 13 18 20 14 24 M14 40 C9 38 7 34 7 30 M50 52 V38 M50 38 C47 35 47 30 50 27 C53 30 53 35 50 38" />
      <path d="M4 53 Q11 50 18 53 T32 53 T46 53 T60 53 M8 59 Q15 56 22 59 T36 59 T50 59" />
    </>
  ),
  // Pharaoh's gate at Tahpanhes, and the stones Jeremiah hid in the paving
  tahpanhes: () => (
    <>
      <path d="M4 48 H60 M7 48 L11 14 H25 L27 48 M57 48 L53 14 H39 L37 48 M9 14 H27 M37 14 H55" />
      <path d="M26 27 H38 M27 32 H37 M14 24 H21 M43 24 H50" />
      <path d="M12 48 L4 60 H60 L52 48 M26 48 L23 60 M38 48 L41 60" />
      <path d="M28 57 L30 53 H34 L36 57 Z M12 57 L14 54 H18 L19 57 Z M45 57 L46 54 H50 L52 57 Z" />
    </>
  ),
  // the road to Egypt by night
  nightroad: () => (
    <>
      <path d="M22 6 C13 8 11 20 19 25 C24 28 30 26 32 22 C24 23 18 15 22 6 Z" />
      <path d="M4 46 C16 40 26 44 34 43 C44 42 52 38 60 40 M20 60 C24 53 36 52 33 44 M42 60 C42 53 42 50 36 44" />
      <path d="M50 40 C51 32 50 26 48 20 M48 20 C43 16 39 18 37 22 M48 20 C44 21 42 25 42 28 M48 20 C53 16 57 18 59 22 M48 20 C52 21 54 25 54 28 M48 20 C47 15 49 12 52 11" />
      <path d="M36 8 V12 M34 10 H38 M8 30 V34 M6 32 H10" />
    </>
  ),
  // the altar Isaiah saw in Egypt, the river before it
  nilealtar: () => (
    <>
      <path d="M18 48 V30 H46 V48 M15 30 L14 24 L20 27 H44 L50 24 L49 30 Z M12 48 H52" />
      <path d="M32 26 C24 23 26 16 30 13 C31 10 31 8 31 5 C37 9 41 16 38 21 C37 24 35 25 32 26 Z" />
      <path d="M23 36 H41 M23 41 H41" />
      <path d="M4 54 Q11 51 18 54 T32 54 T46 54 T60 54 M8 60 Q15 57 22 60 T36 60 T50 60" />
    </>
  ),
  horeb: (paper) => (
    <>
      <path d="M10 55 H54" />
      <path
        d="M18 52 C12 50 12 43 18 41 C17 35 25 32 29 36 C32 31 40 32 41 37 C47 36 51 43 47 47 C51 51 46 55 42 52 Z"
        fill={paper}
      />
      <path d="M24 37 C21 31 24 27 25 22 C28 27 30 31 27 37" />
      <path d="M33 34 C30 26 33 21 34 13 C38 20 40 27 36 34" />
      <path d="M41 37 C39 32 41 29 43 25 C46 30 46 34 44 37" />
      <path d="M22 46 q3 -2 5 0 M34 45 q3 -2 5 0" />
    </>
  ),
  sea: () => (
    <>
      <path d="M6 56 H58" />
      <path d="M8 56 V30 C8 22 17 20 18 27 C19 31 15 32 14 29 M18 28 V56" />
      <path d="M56 56 V30 C56 22 47 20 46 27 C45 31 49 32 50 29 M46 28 V56" />
      <path d="M9 38 Q12.5 36 16 38 M9 46 Q12.5 44 16 46 M48 38 Q51.5 36 55 38 M48 46 Q51.5 44 55 46" />
      <path d="M32 56 V26" strokeDasharray="2.5 3" />
      <path d="M29 30 L32 25 L35 30" />
    </>
  ),
  sinai: (paper) => (
    <>
      <path d="M4 52 L20 30 L28 38 L36 25 L60 52" />
      <path d="M17 57 V41 a6.5 6.5 0 0 1 13 0 V57 Z" fill={paper} />
      <path d="M34 57 V41 a6.5 6.5 0 0 1 13 0 V57 Z" fill={paper} />
      <path d="M20.5 45 H26.5 M20.5 49 H26.5 M20.5 53 H26.5 M37.5 45 H43.5 M37.5 49 H43.5 M37.5 53 H43.5" />
    </>
  ),
  moab: () => (
    <>
      <path d="M6 55 Q30 52 58 55" />
      <path d="M9 54 L23 33 L37 54 M23 33 V40 M19 54 L23 44 L27 54" />
      <path d="M21 33 L23 29 L25 33" />
      <path d="M47 53 C43 47 51 43 47 37 C43 31 51 27 47 21 C45 17 49 13 52 15" />
      <path d="M53 50 C50 46 55 43 53 39" />
    </>
  ),
  // The law in Deuteronomy 21 about a body on a tree: the bare tree alone
  tree: () => (
    <>
      <path d="M8 56 Q32 52 56 56" />
      <path d="M28 54 C30 44 29 38 29 30 M36 54 C34 44 35 38 35 30" />
      <path d="M29 34 C24 28 17 28 12 21 M20 27 C19 22 21 18 19 13" />
      <path d="M35 32 C41 28 47 27 52 19 M44 27 C44 21 42 18 45 12" />
      <path d="M29 30 C28 22 31 16 29 8 M35 30 C34 24 37 19 36 13" />
    </>
  ),
  uz: () => (
    <>
      <path d="M11 13 C20 18 44 9 53 14" />
      <path d="M15 21 C24 26 41 17 49 22" />
      <path d="M20 29 C27 33 38 26 44 30" />
      <path d="M24 37 C29 40 35 35 40 38" />
      <path d="M28 44 C30 46 34 43 36 45" />
      <path d="M31 50 L32 54" />
      <path d="M8 57 H56" />
    </>
  ),
  // ---- Arcs 3 and 4
  // Jonathan's bow and the arrow he shot past the boy
  arrow: () => (
    <>
      <path d="M18 8 C36 16 36 48 18 56" />
      <path d="M18 8 L12 32 L18 56" />
      <path d="M12 32 H54 M48 27 L55 32 L48 37" />
      <path d="M12 32 l-5 -4 M12 32 l-5 4 M17 32 l-5 -4 M17 32 l-5 4" />
      <path d="M36 57 q3 -4 6 0 q3 -4 6 0 q3 -4 6 0" />
    </>
  ),
  // the Bread of the Presence: twelve flat loaves, two stacks of six (Lev 24:6)
  loaves: (paper) => (
    <>
      <path d="M6 44 H58 V49 H6 Z M13 49 V58 M51 49 V58" />
      <ellipse cx="20" cy="41" rx="10" ry="3.2" fill={paper} />
      <ellipse cx="44" cy="41" rx="10" ry="3.2" fill={paper} />
      <ellipse cx="20" cy="36" rx="10" ry="3.2" fill={paper} />
      <ellipse cx="44" cy="36" rx="10" ry="3.2" fill={paper} />
      <ellipse cx="20" cy="31" rx="10" ry="3.2" fill={paper} />
      <ellipse cx="44" cy="31" rx="10" ry="3.2" fill={paper} />
      <ellipse cx="20" cy="26" rx="10" ry="3.2" fill={paper} />
      <ellipse cx="44" cy="26" rx="10" ry="3.2" fill={paper} />
      <ellipse cx="20" cy="21" rx="10" ry="3.2" fill={paper} />
      <ellipse cx="44" cy="21" rx="10" ry="3.2" fill={paper} />
      <ellipse cx="20" cy="16" rx="10" ry="3.2" fill={paper} />
      <ellipse cx="44" cy="16" rx="10" ry="3.2" fill={paper} />
      <path d="M17 15.5 h2 M22 16.5 h1.5 M41 15.5 h2 M46 16.5 h1.5" />
    </>
  ),
  // a jar tipped, its water running out
  jar: () => (
    <>
      <path d="M12 15 C20 5 36 10 40 20 L44 24 L36 34 L31 31 C20 34 8 26 12 15 Z" />
      <path d="M46 22 L34 37" />
      <path d="M22 9 C24 2 36 4 36 13" />
      <path d="M42 32 C46 38 46 46 45 54 M38 36 C41 42 41 48 40 54" />
      <path d="M28 57 q4 -3 8 0 t8 0 t8 0 t6 0" />
    </>
  ),
  // the manger, and the heart that kept the night
  keptheart: () => (
    <>
      <path d="M12 34 H52 L46 48 H18 Z M20 48 L13 59 M44 48 L51 59 M18 59 L24 48 M46 59 L40 48" />
      <path d="M15 41 H49 M14 34 L10 29 M22 34 L20 29 M42 34 L44 29 M50 34 L54 29" />
      <path d="M32 27 C22 20 19 16 19 11 C19 5 28 3 32 10 C36 3 45 5 45 11 C45 16 42 20 32 27 Z" />
    </>
  ),
  // Simeon's words to Mary
  swordheart: () => (
    <>
      <path d="M32 55 C14 42 8 34 8 25 C8 12 25 9 32 21 C39 9 56 12 56 25 C56 34 50 42 32 55 Z" />
      <path d="M54 5 L36 28 M59 9 L41 32 M36 28 L41 32 M48 4 L62 15" />
      <path d="M26 41 L19 50 L18 56 L23 53 L30 44 Z" />
    </>
  ),
  // the temple steps, and a teacher's scroll
  templesteps: () => (
    <>
      <path d="M4 58 H60 M9 58 V51 H55 V58 M15 51 V44 H49 V51" />
      <path d="M20 14 H44 V36 H20 Z M16 11 H20 V39 H16 Z M44 11 H48 V39 H44 Z" />
      <path d="M18 11 V7 M18 39 V43 M46 11 V7 M46 39 V43" />
      <path d="M25 20 H39 M25 25 H37 M25 30 H39" />
    </>
  ),
  // three of the six stone jars at Cana
  stonejars: () => (
    <>
      <path d="M4 57 H60 M24 26 H40 M26 26 C26 31 19 34 19 42 C19 50 24 57 27 57 H37 C40 57 45 50 45 42 C45 34 38 31 38 26" />
      <path d="M19 42 H45 M20 37 H44" />
      <path d="M5 34 H15 M7 34 C7 38 3 40 3 46 C3 52 6 57 8 57 M13 34 C13 36 15 38 17 40" />
      <path d="M49 34 H59 M57 34 C57 38 61 40 61 46 C61 52 58 57 56 57 M51 34 C51 36 49 38 47 40" />
      <path d="M32 7 C28 13 27 15 27 17 a5 5 0 0 0 10 0 C37 15 36 13 32 7 Z" />
    </>
  ),
  // the full house, seen from outside its door
  housedoor: () => (
    <>
      <path d="M4 57 H60 M9 57 V19 H55 V57 M5 19 H59 V13 H5 Z" />
      <path d="M24 57 V31 H40 V57 M24 31 L35 35 V57" />
      <path d="M31 46 h0.1" strokeWidth={2.6} />
      <path d="M13 27 H19 V34 H13 Z M45 27 H51 V34 H45 Z" />
    </>
  ),
  // the upstairs room in Jerusalem, its lamp lit
  upperroom: () => (
    <>
      <path d="M4 58 H60 M10 58 V10 H54 V58 M6 10 H58 M10 38 H54" />
      <path d="M32 10 V17 M25 23 C25 28 39 28 39 23 Z M32 23 C29 21 30 18 32 16 C34 18 35 21 32 23" />
      <path d="M15 58 V53 H22 V48 H29 V43 H36 V38" />
      <path d="M21 20 L17 17 M20 26 H15 M43 20 L47 17 M44 26 H49" />
    </>
  ),
  // David's altar on the threshing floor, answered with fire
  altarfire: () => (
    <>
      <path d="M6 56 H58 M16 56 V38 H48 V56 M13 38 H51 V33 H13 Z" />
      <path d="M16 47 H48 M27 38 V47 M38 38 V47 M22 47 V56 M33 47 V56 M43 47 V56" />
      <path d="M32 33 C22 30 22 22 28 17 C28 21 30 22 31 22 C30 16 32 11 36 7 C35 14 43 18 42 25 C42 29 38 32 32 33 Z" />
      <path d="M32 33 C28 30 30 26 33 24 C33 28 37 28 32 33" />
    </>
  ),
  // the cloud that filled Solomon's house
  cloudhouse: () => (
    <>
      <path d="M8 57 H56 M12 53 H52 M14 53 V30 M50 53 V30 M10 30 H54 V25 H10 Z" />
      <path d="M22 53 V34 M42 53 V34 M20 34 H24 M40 34 H44" />
      <path d="M27 53 C24 50 25 46 28 46 C26 42 30 39 32 41 C35 38 39 42 37 45 C40 47 39 51 37 53" />
      <path d="M18 21 C12 21 12 14 18 14 C19 8 27 7 30 11 C34 6 43 8 43 14 C50 13 51 21 45 21 Z" />
    </>
  ),
  // the gate where Jeremiah stood
  templegate: () => (
    <>
      <path d="M10 52 V14 H54 V52 M7 14 H57 V9 H7 Z M6 52 H58 M3 57 H61" />
      <path d="M20 52 V28 a12 12 0 0 1 24 0 V52" />
      <path d="M20 28 L27 32 V52 M44 28 L37 32 V52" />
      <path d="M10 26 H18 M46 26 H54 M10 39 H20 M44 39 H54" />
    </>
  ),
  // the wheels beside the cherubim, as the glory leaves
  wheels: () => (
    <>
      <circle cx="21" cy="43" r="14" />
      <circle cx="21" cy="43" r="3" />
      <path d="M21 29 V40 M21 46 V57 M7 43 H18 M24 43 H35 M11 33 L19 41 M23 45 L31 53 M31 33 L23 41 M19 45 L11 53" />
      <path d="M35 33 a14 14 0 1 1 0 20" />
      <circle cx="45" cy="43" r="3" />
      <path d="M45 29 V40 M45 46 V57 M48 43 H59 M47 41 L55 33 M47 45 L55 53 M43 41 L38 36 M43 45 L38 50" />
      <path d="M33 25 C29 13 17 7 4 8 C6 12 9 14 13 15 C11 16 11 17 10 18 C14 21 18 21 21 20 C20 22 21 23 20 24 C25 26 30 27 33 25 C36 27 41 26 46 24 C45 23 46 22 45 20 C48 21 52 21 56 18 C55 17 55 16 53 15 C57 14 60 12 62 8 C49 7 37 13 33 25" />
    </>
  ),
  // new walls going up on the old foundation
  courses: () => (
    <>
      <path d="M5 56 H59 M8 56 V46 H56 V56 M8 46 V36 H56 V46 M8 36 V26 H36 V36" />
      <path d="M22 56 V46 M40 56 V46 M15 46 V36 M31 46 V36 M47 46 V36 M22 36 V26" />
      <path d="M50 36 V8 H26 M50 14 L43 8 M30 8 V14 M25 14 H35 V21 H25 Z" />
    </>
  ),
  // a mason's mallet and chisel: "Work! For I am with you"
  mallet: () => (
    <>
      <path d="M8 58 V44 H56 V58 Z M8 51 H26 M38 51 H56" />
      <path d="M29 24 H35 V34 H29 Z M30 34 L28 44 H36 L34 34" />
      <g transform="rotate(-10 32 14)">
        <path d="M21 6 H42 V20 H21 Z M42 10 H61 V16 H42" />
      </g>
      <path d="M22 40 L17 36 M42 40 L47 36 M21 31 L15 29 M43 31 L49 29" />
    </>
  ),
  // Ruth and Naomi's road up to Bethlehem
  homeward: () => (
    <>
      <path d="M6 34 Q18 22 32 27 Q46 18 58 30" />
      <path d="M24 25 V17 H31 V21 H37 V15 H44 V23 M27 17 v3 M40 15 v3" />
      <path d="M34 27 C28 33 44 37 34 43 C26 48 20 52 18 58" />
      <path d="M38 27 C36 32 52 37 44 44 C38 49 36 53 36 58" />
      <path d="M8 46 h7 M50 52 h7" />
    </>
  ),
  // the wings Boaz says she has come under
  wing: () => (
    <>
      <path d="M32 24 C26 12 14 10 5 14 C5 20 7 24 11 26 C10 31 13 35 17 36 C17 41 21 44 26 44 C27 47 29 49 32 50" />
      <path d="M32 24 C38 12 50 10 59 14 C59 20 57 24 53 26 C54 31 51 35 47 36 C47 41 43 44 38 44 C37 47 35 49 32 50" />
      <path d="M11 26 C16 27 21 25 25 22 M17 36 C22 36 26 33 28 29 M26 44 C29 42 31 39 31 36" />
      <path d="M53 26 C48 27 43 25 39 22 M47 36 C42 36 38 33 36 29 M38 44 C35 42 33 39 33 36" />
    </>
  ),
  // the heap of winnowed grain, under the moon
  grainheap: () => (
    <>
      <path d="M8 54 C18 50 22 32 32 32 C42 32 46 50 56 54 Z" />
      <path d="M28 40 h1.5 M35 39 h1.5 M24 47 h1.5 M31 46 h1.5 M39 47 h1.5" />
      <path d="M48 8 A9 9 0 1 0 56 21 A8 8 0 0 1 48 8 Z" />
      <path d="M14 12 v5 M11.5 14.5 h5 M27 18 v4 M25 20 h4" />
    </>
  ),
  // the sandal handed over at the gate
  sandal: () => (
    <>
      <path d="M32 6 C43 6 46 17 44 27 C42 35 43 40 43 47 C43 54 38 58 32 58 C26 58 21 54 21 47 C21 40 22 35 20 27 C18 17 21 6 32 6 Z" />
      <path d="M32 14 V20 M32 20 C28 25 24 29 20.5 31 M32 20 C36 25 40 29 43.5 31" />
      <path d="M32 20 V38 M21.5 41 Q32 35 42.5 41 M21.5 45 Q32 39 42.5 45" />
    </>
  ),
  // a new shoot with three buds: Obed, Jesse, David
  shoot: () => (
    <>
      <path d="M32 56 C30 42 34 34 32 20" />
      <path d="M32 44 C24 42 18 36 18 28 M32 38 C40 36 46 30 46 22" />
      <path d="M32 20 q-5 -6 0 -12 q5 6 0 12 M18 28 q-6 -4 -3 -11 q6 4 3 11 M46 22 q-3 -7 3 -11 q3 7 -3 11" />
      <path d="M32 50 q-8 2 -11 -3 q7 -3 11 3 M33 48 q7 1 10 -4 q-7 -2 -10 4" />
      <path d="M16 57 H48" />
    </>
  ),
  jericho: () => (
    <>
      <path d="M6 56 H58" />
      <path d="M10 56 V32 H20 V56 M10 32 v-3 h3 v3 M17 32 v-3 h3 v3" />
      <path d="M44 56 V34 H54 V56 M44 34 v-3 h3 v3 M51 34 v-3 h3 v3" />
      <path d="M20 40 H30 L33 44 L36 42 L39 47 L44 45" />
      <path d="M20 47 H29 M24 40 V47" />
      <circle cx="33" cy="53" r="2" />
      <circle cx="38.5" cy="54" r="1.6" />
      <circle cx="36" cy="49.5" r="1.4" />
      <path d="M24 15 Q35 18 46 8 L48.5 11 Q36 23 24 19 Z" />
    </>
  ),
  ophrah: () => (
    <>
      <path d="M22 56 C14 50 16 37 24 33 H40 C48 37 50 50 42 56 Z" />
      <path d="M26 33 V28 H38 V33 M20 44 H44" />
      <path d="M32 27 C27 21 31 15 32 8 C35 15 38 21 32 27 Z" />
      <path d="M32 24 C30.5 21 32 18 32 15" />
    </>
  ),
  // Elah: David's shepherd's crook, a stone flying from the sling, and the
  // five smooth stones from the brook (1 Samuel 17:40)
  elah: () => (
    <>
      <path d="M13 52 V20 Q13 10 21 10 Q28 10 28 17" />
      <circle cx="49" cy="15" r="3.2" />
      <path d="M26 30 Q35 21 43 18 M30 36 Q39 28 45 23" />
      <ellipse cx="22" cy="49" rx="3.4" ry="2.4" />
      <ellipse cx="30" cy="47" rx="3" ry="2.2" />
      <ellipse cx="38" cy="49" rx="3.4" ry="2.4" />
      <ellipse cx="46" cy="47" rx="3" ry="2.2" />
      <ellipse cx="53" cy="49.5" rx="3" ry="2.2" />
      <path d="M6 56 Q12 54 18 56 T30 56 T42 56 T58 56" />
      <path d="M12 60.5 Q18 58.5 24 60.5 T36 60.5 T50 60.5" />
    </>
  ),
  davidcity: (paper) => (
    <>
      <path d="M4 57 Q32 34 60 57" />
      <path d="M18 46 V34 H46 V46 Z" fill={paper} />
      <path d="M18 34 v-3 h4 v3 M42 34 v-3 h4 v3" />
      <path
        d="M27 34 V23 H37 V34 Z M27 23 v-3 h3 v3 M34 23 v-3 h3 v3"
        fill={paper}
      />
      <path d="M30 46 V40 a2 2 0 0 1 4 0 V46" />
    </>
  ),
  gibeon: () => (
    <>
      <path d="M20 56 V42 H44 V56 Z M20 42 v-3 M44 42 v-3" />
      <path d="M20 49 H44 M32 42 V49 M26 49 V56 M38 49 V56" />
      <path d="M32 40 C28 35 36 31 32 26 C28 21 34 18 33 14" />
      <path d="M50 9 a7 7 0 1 0 6 11 a6 6 0 1 1 -6 -11 Z" />
      <circle cx="12" cy="16" r="1.1" fill="currentColor" />
      <circle cx="19" cy="9" r="1.1" fill="currentColor" />
      <circle cx="44" cy="26" r="1.1" fill="currentColor" />
    </>
  ),
  carmel: () => (
    <>
      <path d="M20 50 V40 H44 V50 Z M20 45 H44 M28 40 V45 M36 45 V50" />
      <path d="M26 40 C23 34 27 31 28 26 C30 31 32 34 30 40" />
      <path d="M35 40 C32 33 36 30 37 24 C40 30 42 34 39 40" />
      <path d="M42 4 L36 13 H41 L35 22" />
      <path d="M10 50 Q32 61 54 50" />
      <path d="M18 53.5 Q22 51.5 26 53.5 T34 53.5 T42 53.5 T48 53" />
    </>
  ),
  samaria: (paper) => (
    <>
      <path d="M4 57 Q32 40 60 57" />
      <path d="M18 48 V36 H46 V48 Z" fill={paper} />
      <path d="M18 36 V30 H24 V36 M40 36 V30 H46 V36" />
      <path d="M28 36 C25 30 28 26 29 20 C32 26 34 30 31 36" />
      <path d="M35 36 C33 32 35 29 36 25 C39 30 39 33 37 36" />
      <path d="M54 10 L44 20 M54 10 l-1 4.5 M54 10 l-4.5 1" />
    </>
  ),
  babylon: (paper) => (
    <>
      <path d="M6 56 H58" />
      <path d="M12 56 V24 H22 V56 M42 56 V24 H52 V56" />
      <path d="M12 24 v-3 h3 v3 M19 24 v-3 h3 v3 M42 24 v-3 h3 v3 M49 24 v-3 h3 v3" />
      <path d="M22 56 V36 a10 10 0 0 1 20 0 V56" fill={paper} />
      <path d="M22 30 H42 M12 32 H22 M42 32 H52 M12 40 H22 M42 40 H52" />
      <circle cx="17" cy="47" r="2" />
      <circle cx="47" cy="47" r="2" />
      <path d="M27 44 h6 l2 -2 M28 44 v3 M32 44 v3" />
    </>
  ),
  watergate: (paper) => (
    <>
      <path d="M6 56 H58" />
      <path d="M12 56 V24 H52 V56" />
      <path d="M12 24 v-3 h4 v3 M20 24 v-3 h4 v3 M28 24 v-3 h4 v3 M36 24 v-3 h4 v3 M44 24 v-3 h4 v3" />
      <path d="M22 56 V40 a10 10 0 0 1 20 0 V56" />
      <path d="M24 42 H40 V52 H24 Z" fill={paper} />
      <path d="M24 40.5 V53.5 M40 40.5 V53.5 M27.5 45 H36.5 M27.5 49 H34" />
    </>
  ),
  bethlehem: () => (
    <>
      <path d="M24 56 L32 40 L40 56 M29 56 L32 40 L35 56" />
      <path d="M27.5 45 H36.5" />
      <path d="M32 40 L24 20 M32 40 L32 16 M32 40 L40 20 M32 40 L19 26 M32 40 L45 26" />
      <path d="M24 20 q-3 -5 -1 -9 q3 4 1 9 M32 16 q-2 -5 0 -9 q2 4 0 9 M40 20 q1 -5 -1 -9 q-3 4 1 9" />
      <path d="M19 26 q-5 -3 -6 -7 q5 1 6 7 M45 26 q5 -3 6 -7 q-5 1 -6 7" />
      <path d="M8 57 H56" />
    </>
  ),
  songbook: () => (
    <>
      <path d="M22 52 C13 40 17 25 22 12 M42 52 C51 40 47 25 42 12" />
      <path d="M19 19 H45" />
      <path d="M22 52 Q32 60 42 52 Z" />
      <path d="M27 19 V54 M32 19 V55.5 M37 19 V54" />
    </>
  ),
  wisdom: (paper) => (
    <>
      <path d="M18 18 H46 V46 H18 Z" fill={paper} />
      <path d="M13 15 h5 v34 h-5 Z M46 15 h5 v34 h-5 Z" fill={paper} />
      <path d="M15.5 15 v-3 M15.5 49 v3 M48.5 15 v-3 M48.5 49 v3" />
      <path d="M22 25 H42 M22 30 H40 M22 35 H42 M22 40 H35" />
    </>
  ),
  joppa: () => (
    <>
      <path d="M10 42 H54 L47 51 H17 Z" />
      <path d="M32 42 V9 M32 12 L47 37 H32" />
      <path d="M32 9 l6 2 l-6 2" />
      <path d="M6 56 Q12 53 18 56 T30 56 T42 56 T54 56 T60 56" />
    </>
  ),
  tekoa: () => (
    <>
      <path d="M8 56 H58" />
      <path d="M14 42 C10 42 10 34 16 34 C16 28 26 28 28 32 C34 30 38 36 34 40 C36 46 28 46 26 44 C22 47 16 46 14 42 Z" />
      <path d="M34 36 l6 -3 l2 5 l-6 2" />
      <path d="M18 45 V55 M24 46 V55 M30 45 V55" />
      <path d="M50 56 V20 a5 5 0 0 0 -10 0 v3" />
    </>
  ),
  susa: () => (
    <>
      <path d="M20 30 L23 20 L32 27 L41 20 L44 30 Z M20 30 H44 V35 H20 Z" />
      <circle cx="23" cy="18.5" r="1.4" />
      <circle cx="41" cy="18.5" r="1.4" />
      <path d="M12 56 L48 42" />
      <circle cx="51" cy="40.8" r="3" />
    </>
  ),
  menorah: () => (
    <>
      <path d="M32 50 V20 M24 56 H40 M28 56 L32 50 L36 56" />
      <path d="M32 44 C14 44 14 30 14 20 M32 44 C50 44 50 30 50 20" />
      <path d="M32 38 C20 38 20 28 20 20 M32 38 C44 38 44 28 44 20" />
      <path d="M32 32 C26 32 26 26 26 20 M32 32 C38 32 38 26 38 20" />
      <path d="M11.5 20 H52.5" />
      {[14, 20, 26, 32, 38, 44, 50].map((x) => (
        <path key={x} d={`M${x} 17 c-1.6 -2 -0.4 -4 0 -6 c0.4 2 1.6 4 0 6 Z`} />
      ))}
    </>
  ),
  // ---- Arcs 5 to 7
  manger: (paper) => (
    <>
      <path d="M8 57 H56" />
      <path d="M14 57 L26 38 M26 57 L14 38 M38 57 L50 38 M50 57 L38 38" />
      <path d="M15 36 H49 L44 46 H20 Z" fill={paper} />
      <path d="M17 36 q3 -4 6 -1 q3 -4 6 0 q3 -4 6 0 q3 -4 6 0 q3 -4 6 1" />
      <path d="M32 4 V20 M24 12 H40 M28.5 8.5 L35.5 15.5 M35.5 8.5 L28.5 15.5" />
    </>
  ),
  lily: () => (
    <>
      <path d="M32 58 C31 46 33 36 32 26" />
      <path d="M32 50 C24 48 20 42 19 36 C25 40 29 44 32 50 Z" />
      <path d="M32 43 C40 41 44 35 45 29 C39 33 35 37 32 43 Z" />
      <path d="M32 26 C26 22 22 16 21 10 C26 14 30 18 32 26" />
      <path d="M32 26 C38 22 42 16 43 10 C38 14 34 18 32 26" />
      <path d="M32 26 C29.5 19 29.5 12 32 6 C34.5 12 34.5 19 32 26" />
    </>
  ),
  fish: () => (
    <>
      <path d="M14 22 C20 14 32 14 38 22 C32 30 20 30 14 22 Z M38 22 L46 16 V28 Z" />
      <path d="M50 40 C44 32 32 32 26 40 C32 48 44 48 50 40 Z M26 40 L18 34 V46 Z" />
      <path d="M19 21 h0.1 M45 39 h0.1" strokeWidth={2.6} />
      <path d="M6 56 q4 -3 8 0 t8 0 t8 0 t8 0 t8 0 t8 0" />
    </>
  ),
  mount: () => (
    <>
      <path d="M4 56 C16 32 26 26 34 28 C44 30 52 40 60 56" />
      <path d="M14 16 q3 -3 6 0 q3 -3 6 0 M36 10 q2.5 -2.5 5 0 q2.5 -2.5 5 0" />
      <path d="M20 56 V49 M27 56 V47 M44 56 V49" />
      <circle cx="20" cy="47" r="2" />
      <circle cx="27" cy="45" r="2" />
      <circle cx="44" cy="47" r="2" />
    </>
  ),
  keys: (paper) => (
    <>
      <path d="M20.5 20.5 L50 50 M44 44 l4 -4 M48 48 l4 -4" />
      <path d="M43.5 20.5 L14 50 M20 44 l-4 -4 M16 48 l-4 -4" />
      <circle cx="16" cy="16" r="6" fill={paper} />
      <circle cx="48" cy="16" r="6" fill={paper} />
      <circle cx="16" cy="16" r="2" />
      <circle cx="48" cy="16" r="2" />
    </>
  ),
  golgotha: () => (
    <>
      <path d="M6 56 C18 40 26 36 32 36 C38 36 46 40 58 56" />
      <path d="M32 36 V8 M24 16 H40" />
      <path d="M16 46 V28 M11 33 H21 M48 46 V28 M43 33 H53" />
    </>
  ),
  tomb: (paper) => (
    <>
      <path d="M2 56 H62" />
      <path d="M4 56 V30 C4 18 18 12 30 13 C38 14 42 18 44 26" />
      <path d="M16 56 V40 a8 8 0 0 1 16 0 V56" />
      <circle cx="46" cy="45" r="11" fill={paper} />
      <circle cx="46" cy="45" r="6" />
      <path d="M54 12 L58 8 M50 9 V4 M57 17 H62" />
    </>
  ),
  flames: () => (
    <>
      {(
        [
          [32, 36, 28],
          [17, 42, 18],
          [47, 42, 18],
        ] as const
      ).map(([x, b, h]) => {
        const w = h * 0.32;
        return (
          <path
            key={x}
            d={`M${x} ${b} C${x - w} ${b - h * 0.25} ${x - w * 0.6} ${b - h * 0.7} ${x} ${b - h} C${x + w * 0.2} ${b - h * 0.65} ${x + w} ${b - h * 0.5} ${x + w * 0.6} ${b - h * 0.2} C${x + w * 0.4} ${b - h * 0.05} ${x + w * 0.2} ${b} ${x} ${b} Z`}
          />
        );
      })}
      <path d="M8 50 C20 44 30 56 42 50 S56 46 58 48" />
      <path d="M10 58 C22 52 32 62 54 56" />
    </>
  ),
  helmet: (paper) => (
    <>
      <path d="M18 40 C18 26 26 20 34 20 C44 20 50 28 50 38 L54 44" />
      <path d="M14 40 H50 M24 40 V50 H32 V40" />
      <path
        d="M16 24 C22 10 42 8 52 20 L48 24 C40 15 25 16 20 27 Z"
        fill={paper}
      />
      <path d="M24 19 l2 4 M30 15 l1 4 M37 14 v4 M44 16 l-1 4" />
      <path d="M6 58 q4 -3 8 0 t8 0 t8 0 t8 0 t8 0 t8 0" />
    </>
  ),
  arch: () => (
    <>
      <path d="M10 14 H54 V20 H10 Z M8 20 H56 M22 17 H42" />
      <path d="M10 20 V56 H24 V38 a8 8 0 0 1 16 0 V56 H54 V20" />
      <path d="M15 24 V52 M49 24 V52" />
      <path d="M4 56 H60 M28 56 L22 62 M36 56 L42 62" />
    </>
  ),
  patmos: () => (
    <>
      <path d="M10 50 C16 36 24 30 30 34 C34 26 44 26 48 38 C52 42 54 46 56 50" />
      <path d="M30 50 v-5 a3 3 0 0 1 6 0 v5" />
      <path d="M4 52 q4 -3 8 0 t8 0 t8 0 t8 0 t8 0 t8 0 t8 0 M8 58 q4 -3 8 0 t8 0 t8 0 t8 0 t8 0 t8 0" />
      {(
        [
          [9, 26],
          [15, 18],
          [23, 12],
          [32, 10],
          [41, 12],
          [49, 18],
          [55, 26],
        ] as const
      ).map(([x, y]) => (
        <path
          key={x}
          d={`M${x} ${y - 2.5} V${y + 2.5} M${x - 2.5} ${y} H${x + 2.5}`}
        />
      ))}
    </>
  ),
  newcity: (paper) => (
    <>
      <path d="M6 26 V10 H58 V26 M6 10 v-3 h4 v3 M18 10 v-3 h4 v3 M30 10 v-3 h4 v3 M42 10 v-3 h4 v3 M54 10 v-3 h4 v3" />
      <path d="M12 26 V20 a3 3 0 0 1 6 0 V26 M29 26 V20 a3 3 0 0 1 6 0 V26 M46 26 V20 a3 3 0 0 1 6 0 V26" />
      <path d="M4 34 C18 28 26 38 34 32 S50 30 60 34 M4 40 C18 34 26 44 34 38 S50 36 60 40" />
      <path d="M16 60 V50 M48 60 V50" />
      <circle cx="16" cy="45" r="7" fill={paper} />
      <circle cx="48" cy="45" r="7" fill={paper} />
      <path
        d="M13 44 h0.1 M18 47 h0.1 M45 47 h0.1 M50 44 h0.1"
        strokeWidth={2.6}
      />
    </>
  ),
  letter: (paper) => (
    <>
      <path d="M12 8 H42 L48 14 V58 H12 Z" fill={paper} />
      <path d="M42 8 V14 H48" />
      <path d="M17 20 H38 M17 26 H43 M17 32 H43 M17 38 H36 M17 44 H40" />
      <circle cx="38" cy="51" r="3.5" />
      <path d="M58 4 C48 8 42 18 42 30 C48 24 54 14 58 4 Z" fill={paper} />
      <path d="M58 4 L36 46" />
    </>
  ),
};

// ---- a stamp, in the book stamp's hand: IM Fell capitals, thin lines, the
// ring broken where the words cross it

export type Frame =
  "circle" | "dashed" | "rings" | "seal" | "diamond" | "square";
/**
 * "inked" is the stamp in its own colour (the awards' and the visas' look).
 * A stop's two finishes of one stamp (passport-two-stamps): "plain", the
 * Explorer's, one dark ink for finishing the stop; "gilt", the Scholar's,
 * the stamp's own colour with gilt laid under its frame, for answering its
 * questions.
 */
export type State = "inked" | "plain" | "gilt" | "ghost" | "empty";

/** The gilt: the awards' gold metal (METAL, tiers.ts), lighter at the ends. */
const GILT_STOPS = [GILT_LIGHT, METAL.gold.metal, GILT_LIGHT];

export { INK, PAPER };

export function hash(s: string) {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

// Rough widths in stamp units, for the place (IM Fell capitals at 14, spaced
// 1) and the date (Geist at the given size, spaced 1.1). Generous on purpose:
// a line a little narrower than it could be beats one that hits the frame.
function placeWidth(t: string) {
  let w = 0;
  for (const c of t)
    w += (c === " " ? 4.5 : c === "I" ? 6 : "MW".includes(c) ? 14 : 11) + 1;
  return w;
}
function dateWidth(t: string, size: number) {
  let w = 0;
  for (const c of t)
    w +=
      (c === " " ? 0.32 : /[0-9]/.test(c) ? 0.62 : c === "–" ? 0.6 : 0.72) *
        size +
      1.1;
  return w;
}

/**
 * How the ink came off the rubber, laid over a faint clean copy: small gaps where the pad was dry and a
 * broad patch of lighter pressure. Seeded by
 * the stamp's id, so each print is uneven in its own way and stays that way.
 */
export function InkTransfer({ id, seed }: { id: string; seed: number }) {
  const s = seed % 997;
  return (
    <defs>
      <filter id={id} x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.4"
          numOctaves={2}
          seed={s}
          result="grain"
        />
        <feColorMatrix
          in="grain"
          type="matrix"
          values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -6 0 0 0 4.5"
          result="speck"
        />
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.028"
          numOctaves={1}
          seed={s + 31}
          result="wash"
        />
        <feColorMatrix
          in="wash"
          type="matrix"
          values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -2 0 0 0 1.95"
          result="press"
        />
        <feComposite
          in="speck"
          in2="press"
          operator="arithmetic"
          k1="1"
          result="mask"
        />
        <feComposite
          in="SourceGraphic"
          in2="mask"
          operator="in"
          result="print"
        />
        {/* A faint clean copy under the print, so every line still reads */}
        <feComponentTransfer in="SourceGraphic" result="base">
          <feFuncA type="linear" slope="0.4" />
        </feComponentTransfer>
        <feMerge>
          <feMergeNode in="base" />
          <feMergeNode in="print" />
        </feMerge>
      </filter>
    </defs>
  );
}

export function Stamp({
  id,
  place,
  date,
  drawing,
  frame = "circle",
  ink = INK.green,
  state = "inked",
  size = 132,
}: {
  id: string;
  place: string;
  date: string;
  drawing: keyof typeof DRAWINGS;
  frame?: Frame;
  ink?: string;
  state?: State;
  size?: number;
}) {
  const uid = `st-${id}`;
  const h = hash(id);
  // Either way, 3° to 14° left or right, picked by the id so a stamp keeps
  // its angle; never quite straight, like a hand stamp
  const lean = (h >>> 3) % 24;
  const tilt = state === "empty" ? 0 : lean < 12 ? -3 - lean : lean - 9;
  const printed = state === "inked" || state === "plain" || state === "gilt";
  const color =
    state === "ghost" ? "#b3ab9c" : state === "plain" ? PLAIN_INK : ink;
  const round =
    frame === "circle" ||
    frame === "dashed" ||
    frame === "rings" ||
    frame === "seal";
  const face = {
    fill: color,
    stroke: "none",
    textAnchor: "middle" as const,
    style: { fontFamily: "var(--font-im-fell), Georgia, serif" },
  };
  const placeText = { ...face, fontSize: 14, letterSpacing: 1 };
  // Numbers read cleaner in a plain sans than in IM Fell's old-style figures
  const dateText = {
    ...face,
    fontSize: 8.5,
    letterSpacing: 1.1,
    fontWeight: 500,
    style: { fontFamily: "var(--font-geist), system-ui, sans-serif" },
  };
  // Ranges get a dash: "1200 to 1050 BC" stamps as "1200–1050 BC"
  const dateLine = date.replace(/(\d)\s+to\s+(\d)/gi, "$1–$2").toUpperCase();

  // The outline, also used for the empty space.
  const r = 47;
  const outline = round ? (
    <circle
      cx="60"
      cy="60"
      r={frame === "seal" ? r + 9.5 : r + (frame === "rings" ? 9 : 0)}
    />
  ) : frame === "diamond" ? (
    <path d="M60 3 L117 60 L60 117 L3 60 Z" />
  ) : (
    <rect x="8" y="8" width="104" height="104" rx="6" />
  );

  if (state === "empty")
    return (
      <svg
        viewBox="0 0 120 120"
        width={size}
        height={size}
        aria-label={`${place}: not reached yet`}
      >
        <g
          fill="none"
          stroke="#c4bba9"
          strokeWidth={1.2}
          strokeDasharray="3 3.5"
        >
          {outline}
        </g>
        <text
          x="60"
          y="64"
          textAnchor="middle"
          fill="#b3a993"
          fontSize={place.length > 9 ? 10 : 13}
          letterSpacing={1}
          style={{ fontFamily: "var(--font-im-fell), Georgia, serif" }}
        >
          {place}
        </text>
      </svg>
    );

  let rings: ReactNode;
  let words: ReactNode;
  let art = { x: 60, y: 60, s: 0.9 };
  if (round) {
    // Place along the top, date along the foot, both reading upright.
    const top = `M ${60 - r} 60 A ${r} ${r} 0 0 1 ${60 + r} 60`;
    const foot = `M ${60 - r} 60 A ${r} ${r} 0 0 0 ${60 + r} 60`;
    const text = (fill: string, stroke?: number) => (
      <>
        <text
          {...placeText}
          fill={fill}
          {...(stroke ? { stroke: fill, strokeWidth: stroke } : {})}
          dominantBaseline="central"
        >
          <textPath href={`#${uid}-top`} startOffset="50%">
            {place}
          </textPath>
        </text>
        <text
          {...dateText}
          fill={fill}
          {...(stroke ? { stroke: fill, strokeWidth: stroke } : {})}
          dominantBaseline="central"
        >
          <textPath href={`#${uid}-foot`} startOffset="50%">
            {dateLine}
          </textPath>
        </text>
      </>
    );
    words = (
      <>
        <defs>
          <path id={`${uid}-top`} d={top} />
          <path id={`${uid}-foot`} d={foot} />
          <mask id={`${uid}-gap`} maskUnits="userSpaceOnUse">
            <rect width="120" height="120" fill="white" />
            {text("black", 9)}
          </mask>
        </defs>
        {text(color)}
      </>
    );
    const main = (
      <circle
        cx="60"
        cy="60"
        r={r}
        strokeDasharray={frame === "dashed" ? "3.4 2.8" : undefined}
        mask={`url(#${uid}-gap)`}
      />
    );
    rings =
      frame === "rings" ? (
        <>
          {main}
          <circle cx="60" cy="60" r={r + 9} strokeWidth={1.2} />
          <circle cx="60" cy="60" r={r + 11.5} strokeWidth={0.8} />
          <circle cx="60" cy="60" r={r - 9} strokeWidth={0.8} />
        </>
      ) : frame === "seal" ? (
        <>
          {main}
          <circle
            cx="60"
            cy="60"
            r={r + 9.5}
            strokeWidth={1.2}
            strokeDasharray="3 2.6"
          />
        </>
      ) : (
        main
      );
    art = { x: 60, y: 60, s: frame === "rings" ? 0.95 : 1.05 };
  } else {
    const diamond = frame === "diamond";
    // Squeeze a line only when its rough width would cross the frame
    const fit = (est: number, max: number) =>
      est > max
        ? { textLength: max, lengthAdjust: "spacingAndGlyphs" as const }
        : {};
    words = diamond ? (
      <>
        {/* A band across the middle carries the place; the date sits below. */}
        <text {...placeText} x="60" y="64.5" {...fit(placeWidth(place), 80)}>
          {place}
        </text>
        <text
          {...dateText}
          fontSize={8}
          x="60"
          y="84"
          {...fit(dateWidth(dateLine, 8), 46)}
        >
          {dateLine}
        </text>
      </>
    ) : (
      <>
        <text {...placeText} x="60" y="28" {...fit(placeWidth(place), 80)}>
          {place}
        </text>
        <text
          {...dateText}
          x="60"
          y="100"
          {...fit(dateWidth(dateLine, 8.5), 74)}
        >
          {dateLine}
        </text>
      </>
    );
    rings = diamond ? (
      <>
        <path d="M60 3 L117 60 L60 117 L3 60 Z" />
        <path
          d="M60 10 L110 60 L60 110 L10 60 Z"
          strokeWidth={0.8}
          strokeDasharray="2.6 2.2"
        />
        <path d="M14 52 H106 M14 70 H106" strokeWidth={1.1} />
      </>
    ) : (
      <>
        <rect x="8" y="8" width="104" height="104" rx="6" />
        <rect x="13" y="13" width="94" height="94" rx="3" strokeWidth={0.8} />
        <path
          d="M24 36 H96 M24 89 H96"
          strokeWidth={0.8}
          strokeDasharray="2.6 2.2"
        />
      </>
    );
    art = diamond ? { x: 60, y: 32, s: 0.56 } : { x: 60, y: 62, s: 0.8 };
  }

  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      role="img"
      aria-label={`${place} stamp, ${date}`}
      style={{
        transform: `rotate(${tilt}deg)`,
        opacity: state === "ghost" ? 0.6 : 1,
      }}
    >
      {printed && <InkTransfer id={`${uid}-ink`} seed={h} />}
      {state === "gilt" && (
        <>
          <defs>
            <linearGradient id={`${uid}-gilt`} x1="0" y1="0" x2="1" y2="1">
              {GILT_STOPS.map((c, i) => (
                <stop key={i} offset={i / 2} stopColor={c} />
              ))}
            </linearGradient>
          </defs>
          {/* the gilt, a wider line under the frame, so the colour keeps its edge */}
          <g
            fill="none"
            stroke={`url(#${uid}-gilt)`}
            strokeWidth={4.6}
            strokeLinecap="round"
            strokeLinejoin="round"
            data-gilt
          >
            {rings}
          </g>
        </>
      )}
      <g
        fill="none"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ color }}
        filter={printed ? `url(#${uid}-ink)` : undefined}
      >
        {rings}
        {words}
        <g
          transform={`translate(${art.x - 32 * art.s} ${art.y - 32 * art.s}) scale(${art.s})`}
          strokeWidth={1.9}
        >
          {DRAWINGS[drawing](PAPER)}
        </g>
      </g>
    </svg>
  );
}
