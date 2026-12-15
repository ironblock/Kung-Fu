import type { Hue } from "./hue.js";

export interface Shape {
  area(): number;
}

interface Hidden {
  depth: number;
}

export type Size = "small" | "large";
type Pair = [number, number];

export enum Tone {
  Light,
  Dark,
}

export class Square implements Shape {
  side = 1;
  area(): number {
    return this.side * this.side;
  }
}

export function measure(shape: Shape): number {
  return shape.area();
}

export const unit: Size = "small";
const hidden: number = 5;
export let shared: number = 1;
let spare: Pair = [0, 0];
