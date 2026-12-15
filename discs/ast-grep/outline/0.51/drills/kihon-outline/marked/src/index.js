// The drawing board as one module: what the rest of the program uses.

import Renderer, { draw, Canvas } from "./render.js";

const app = new Renderer(new Canvas(640, 480));

function paint(shape) {
  return draw(app.canvas, shape);
}

export { paint, Canvas }; // @T01
export * from "./render.js"; // @T01
export { SCALE as scale } from "./render.js"; // @T01
export default app;
