// Shapes for the drawing board: what a shape is, and how one is made.

export interface Shape { // @T01 @T02
  kind: ShapeKind;
  at: Point;
  size: Size;
  label?: string;
}

interface ShapeStyle { // @T02
  stroke: string;
  fill: string;
  width: number;
}

export type Size = { width: number; height: number }; // @T01 @T02

type Point = { x: number; y: number }; // @T02

type ShapeHandler = (shape: Shape) => void; // @T02

export enum ShapeKind { // @T01 @T03
  Box,
  Ring,
  Line,
}

enum Layer { // @T03
  Back = "back",
  Middle = "middle",
  Front = "front",
}

class ShapeBox {
  constructor(public shape: Shape, public layer: Layer, public style: ShapeStyle) {}

  area(): number {
    if (this.shape.kind === ShapeKind.Ring) {
      return Math.PI * (this.shape.size.width / 2) ** 2;
    }
    return this.shape.size.width * this.shape.size.height;
  }

  moveBy(dx: number, dy: number): void {
    this.shape.at = { x: this.shape.at.x + dx, y: this.shape.at.y + dy };
  }
}

function ShapeOf(kind: ShapeKind, at: Point, size: Size): Shape {
  interface Draft {
    kind: ShapeKind;
    at: Point;
  }
  type Corner = "top" | "bottom";
  const draft: Draft = { kind, at };
  const corner: Corner = at.y < 0 ? "top" : "bottom";
  return { ...draft, size, label: corner };
}

namespace Grid {
  export interface Cell {
    row: number;
    column: number;
  }
  export type Span = [Cell, Cell];
  export enum Snap {
    Off,
    Lines,
    Points,
  }
  export const step = 8;
  export function snap(point: Point, mode: Snap): Point {
    if (mode === Snap.Off) {
      return point;
    }
    return { x: Math.round(point.x / step) * step, y: Math.round(point.y / step) * step };
  }
}

let selected: Shape | null = null;
let hovered = null;
const handlers: ShapeHandler[] = [];
const BOARD = { width: 640, height: 480 };

function select(shape: Shape): void {
  selected = shape;
  handlers.forEach((handler) => handler(shape));
}

function onSelect(handler: ShapeHandler): number {
  return handlers.push(handler);
}

function boxFor(shape: Shape): ShapeBox {
  const style: ShapeStyle = { stroke: "black", fill: "white", width: 1 };
  return new ShapeBox(shape, Layer.Middle, style);
}

function inside(point: Point): boolean {
  return point.x >= 0 && point.y >= 0 && point.x < BOARD.width && point.y < BOARD.height;
}

const first = ShapeOf(ShapeKind.Box, Grid.snap({ x: 3, y: 5 }, Grid.Snap.Lines), { width: 10, height: 4 });
select(first);
onSelect((shape) => console.log(shape.kind, inside(shape.at), boxFor(shape).area(), hovered));
