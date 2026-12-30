import type { BrowserContext, Page } from "@playwright/test";

/**
 * Nothing a test plays is heard (tests-play-silent; Rob, 2026-12-29: "i have
 * myrtle lake and music sounds playing but no myrtle browser tab open").
 * Playwright mutes headless Chromium itself (--mute-audio) but has nothing
 * like it for WebKit, so a spec that opens WebKit calls this before its first
 * page load. Every audio element is muted as it plays, and whatever goes
 * through Web Audio (the beds under a reading) meets a gain of 0 just before
 * the speakers. The app can't tell: clips play, end and fade as usual.
 * src/lib/sound/tests-silent.test.ts holds every WebKit spec to it.
 */
export async function silent(target: BrowserContext | Page) {
  await target.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      this.muted = true;
      return play.call(this);
    };
    const connect = AudioNode.prototype.connect as (
      this: AudioNode,
      to: AudioNode | AudioParam,
      ...rest: number[]
    ) => AudioNode | undefined;
    const sinks = new WeakMap<BaseAudioContext, GainNode>();
    AudioNode.prototype.connect = function (
      this: AudioNode,
      to: AudioNode | AudioParam,
      ...rest: number[]
    ) {
      if (!(to instanceof AudioDestinationNode))
        return connect.call(this, to, ...rest);
      let sink = sinks.get(this.context);
      if (!sink) {
        sink = this.context.createGain();
        sink.gain.value = 0;
        connect.call(sink, to);
        sinks.set(this.context, sink);
      }
      connect.call(this, sink, ...rest);
      return to;
    } as typeof AudioNode.prototype.connect;
  });
}
