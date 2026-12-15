// Colours and tones for the drawing board.

export let zoom: number = 1; // @T01

const enum Blend { // @T03
  Normal,
  Multiply,
  Screen,
}

enum Tone { // @T03
  Light = "#eeeeee",
  Mid = "#888888",
  Dark = "#222222",
}

interface Swatch { // @T02
  tone: Tone;
  blend: Blend;
  alpha: number;
}

type ToneName = keyof typeof Tone; // @T02

let mixes = 0;
let lastMix: Swatch | undefined;
const FALLBACK: Swatch = { tone: Tone.Mid, blend: Blend.Normal, alpha: 1 };
const LIMIT = 16;

function toneOf(name: ToneName): Tone {
  return Tone[name];
}

function mix(a: Swatch, b: Swatch): Swatch {
  mixes += 1;
  if (mixes > LIMIT) {
    return FALLBACK;
  }
  lastMix = {
    tone: a.alpha >= b.alpha ? a.tone : b.tone,
    blend: Blend.Multiply,
    alpha: (a.alpha + b.alpha) / 2,
  };
  return lastMix;
}

function zoomIn(): number {
  zoom = Math.min(zoom * 2, 8);
  return zoom;
}

console.log(mix(FALLBACK, { tone: toneOf("Dark"), blend: Blend.Screen, alpha: 0.5 }), zoomIn());
