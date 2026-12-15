// Drawing shapes on a canvas, one frame at a time.

const DEFAULT_SCALE = 2;
let frames = 0;

export function draw(canvas, shape) { // @T01
  canvas.paint(shape);
  frames += 1;
  return canvas;
}

export class Canvas { // @T01
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.painted = [];
  }

  paint(shape) {
    this.painted.push(shape);
  }

  clear() {
    this.painted.length = 0;
  }
}

export const SCALE = DEFAULT_SCALE * 2; // @T01

function scaled(shape) {
  return { ...shape, size: { width: shape.size.width * SCALE, height: shape.size.height * SCALE } };
}

class Layered extends Canvas {
  constructor(width, height, layers) {
    super(width, height);
    this.layers = layers;
  }
}

export default class Renderer { // @T01
  constructor(canvas) {
    this.canvas = canvas;
  }

  frame(shapes) {
    this.canvas.clear();
    shapes.map(scaled).forEach((shape) => draw(this.canvas, shape));
    return frames;
  }
}

const spare = new Layered(320, 240, 3);
spare.paint({ size: { width: 1, height: 1 } });
