import Image from "@/components/myrtle/media-image";
import { cn } from "@/lib/cn";

/**
 * The drawings in Paul's rented house (beyond-room-sample): a wall, the things
 * a reader taps and the near things in front, each its own Flash sketch cut
 * out of its ground (scripts/art/cut-out.mjs), so the layers slide past each
 * other. No photo hangs here: the real objects are in the sheets. Sizes are
 * in cqh, hundredths of the room's height. The floor meets the wall at 75.
 */
const SIZES = {
  "way-out": [673, 954],
  chain: [950, 824],
  door: [770, 1000],
  question: [1000, 748],
  "shut-door": [692, 1000],
  jars: [579, 954],
  lamp: [409, 969],
  "tent-cloth": [983, 741],
} as const;

const src = (name: string) => `/art/beyond/rooms/rented-house/${name}.webp`;

/**
 * One cut-out, `wide` across, in the middle of whatever holds it, with its
 * foot `foot` down the room (or its top at `top`). `stands`: it is on the
 * floor, so it casts a little shade there.
 */
function Drawn({
  name,
  wide,
  foot,
  top,
  stands,
}: {
  name: keyof typeof SIZES;
  wide: number;
  foot?: number;
  top?: number;
  stands?: boolean;
}) {
  const [width, height] = SIZES[name];
  return (
    <span
      className="absolute left-1/2 block -translate-x-1/2"
      style={{
        width: `${wide}cqh`,
        ...(top === undefined
          ? { bottom: `${100 - (foot ?? 100)}cqh` }
          : { top: `${top}cqh` }),
      }}
    >
      {stands && (
        <span className="absolute inset-x-[2%] -bottom-[2.5cqh] h-[10cqh] bg-radial-[closest-side] from-ink/65 to-transparent ink:from-page/65" />
      )}
      <Image
        src={src(name)}
        alt=""
        width={width}
        height={height}
        // the room is at most 38rem high
        sizes={`min(${Math.round(wide * 0.64)}svh, ${Math.round(wide * 6.08)}px)`}
        draggable={false}
        className="relative h-auto w-full max-w-none"
      />
    </span>
  );
}

/**
 * Plaster, a painted band, the floor, and two windows on the roofs of Rome.
 * The wall is always as high as the room, so its floor stays under everyone's
 * feet; where the screen is so wide and low that the drawing runs out,
 * it carries on turned over, so the edges meet. (scripts/art/room-wall.mjs)
 */
export function BackWall() {
  return (
    <span className="absolute inset-0 flex overflow-hidden">
      {[false, true].map((over) => (
        <Image
          key={String(over)}
          src={src("wall")}
          alt=""
          width={1872}
          height={758}
          preload={!over}
          sizes="min(158svh, 1500px)"
          draggable={false}
          className={cn("h-full w-auto max-w-none", over && "-scale-x-100")}
        />
      ))}
    </span>
  );
}

/** The near things, in front of the room: jars, tent cloth, a hanging lamp. */
export function FrontEdge() {
  const near = [
    { at: 0.29, name: "lamp", wide: 15, top: -2 },
    { at: 0.345, name: "jars", wide: 20, foot: 105 },
    { at: 0.65, name: "tent-cloth", wide: 24, foot: 103 },
  ] as const;
  return near.map(({ at, ...drawn }) => (
    <span
      key={drawn.name}
      className="absolute inset-y-0 block w-0"
      style={{ left: `${at * 100}%` }}
    >
      <Drawn {...drawn} />
    </span>
  ));
}

/** An inner door, open on a stair: the way back to the floor plan. */
export const WayOut = () => <Drawn name="way-out" wide={38} foot={77} />;

/** Paul and his guard on a bench, one chain between them. */
export const ChainArt = () => <Drawn name="chain" wide={52} foot={84} stands />;

/** The street door, open, with two people arriving. */
export const DoorArt = () => <Drawn name="door" wide={56} foot={81} />;

/** Three elders at a table with an open scroll. */
export const QuestionArt = () => (
  <Drawn name="question" wide={57} foot={84} stands />
);

/** A door still barred: the next room. */
export const ShutDoor = () => <Drawn name="shut-door" wide={40} foot={78} />;
