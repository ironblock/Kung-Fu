import {
  getCameraPosition,
  getViewMatrix,
  getViewProjectionMatrix,
  projectWorldToScreen,
  type Camera,
  type ScreenProjectionOptions,
} from "@babylonjs/lite";

/**
 * Where a world-space point appears on a canvas that the camera renders to in full.
 *
 * - `x` / `y`: CSS pixels from the canvas's top-left corner. For points outside the
 *   picture these are extrapolated past the edge, so they can drive an edge arrow.
 * - `visible`: true when the point is in front of the camera and inside the picture.
 *   The far clipping plane is ignored, so distant points can still be visible.
 *   A point behind the camera is never visible.
 */
export function labelPosition(
  camera: Camera,
  canvas: HTMLCanvasElement,
  point: { x: number; y: number; z: number },
): { x: number; y: number; visible: boolean } {
  const backingWidth = canvas.width;
  const backingHeight = canvas.height;
  if (!(backingWidth > 0) || !(backingHeight > 0)) {
    return { x: NaN, y: NaN, visible: false };
  }

  const view = getViewMatrix(camera);
  const viewProjection = getViewProjectionMatrix(camera, backingWidth / backingHeight);

  const options: ScreenProjectionOptions = {
    viewport: { x: 0, y: 0, width: backingWidth, height: backingHeight },
    backingWidth,
    backingHeight,
  };

  // Backing pixels are mapped to CSS pixels only when the canvas has a laid-out size.
  // Otherwise the library's cssX/cssY equal the backing-pixel coordinates.
  const cssWidth = canvas.clientWidth;
  const cssHeight = canvas.clientHeight;
  if (cssWidth > 0 && cssHeight > 0) {
    options.cssWidth = cssWidth;
    options.cssHeight = cssHeight;
  }

  // With floating origin the view matrix has no translation, so its zero is the camera position.
  if ((camera as Camera & { _useFloatingOrigin?: boolean })._useFloatingOrigin === true) {
    options.worldOrigin = getCameraPosition(camera);
  }

  const p = projectWorldToScreen(point, view, viewProjection, options);

  // `offscreen` already covers behind-camera and the left/right/top/bottom picture edges.
  // `clipped` is deliberately not used: it also flags near/far depth range, which is not a visibility rule here.
  return {
    x: p.cssX,
    y: p.cssY,
    visible: !p.behindCamera && !p.offscreen,
  };
}
