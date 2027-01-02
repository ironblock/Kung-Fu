import {
  getCameraPosition,
  getEffectiveAspectRatio,
  getViewMatrix,
  getViewProjectionMatrix,
  projectWorldToScreenToRef,
  resolveCameraViewport,
} from "@babylonjs/lite";
import type { Camera, ScreenProjectionOptions, ScreenProjectionResult } from "@babylonjs/lite";

// Reused across calls: projectWorldToScreenToRef performs no allocations.
const scratch: ScreenProjectionResult = {
  x: 0,
  y: 0,
  z: 0,
  cssX: 0,
  cssY: 0,
  clipW: 0,
  behindCamera: false,
  clipped: false,
  offscreen: false,
};

/**
 * Where a world-space point appears on a canvas, in CSS pixels from the canvas's
 * top-left corner.
 *
 * `visible` is true when the point is in front of the camera and inside the picture,
 * regardless of distance (the far clipping plane is ignored). Points behind the camera
 * are never visible. For points outside the picture, `x` and `y` are still the
 * extrapolated position, so they can be used to place an edge arrow.
 */
export function labelPosition(
  camera: Camera,
  canvas: HTMLCanvasElement,
  point: { x: number; y: number; z: number },
): { x: number; y: number; visible: boolean } {
  const backingWidth = canvas.width;
  const backingHeight = canvas.height;
  const cssWidth = canvas.clientWidth;
  const cssHeight = canvas.clientHeight;

  // The projection helpers throw on zero-sized dimensions (for example, a hidden or
  // not-yet-laid-out canvas). Report the point as not visible instead of throwing.
  if (!(backingWidth > 0) || !(backingHeight > 0) || !(cssWidth > 0) || !(cssHeight > 0)) {
    return { x: NaN, y: NaN, visible: false };
  }

  const aspect = getEffectiveAspectRatio(camera, backingWidth, backingHeight);
  const view = getViewMatrix(camera);
  const viewProjection = getViewProjectionMatrix(camera, aspect);

  // A floating-origin (large world rendering) camera gets a view matrix with no
  // translation, so the point must be expressed relative to the camera position.
  // The flag is not in the public Camera type, so it is read through a narrow cast.
  const floatingOrigin = (camera as Camera & { _useFloatingOrigin?: boolean })._useFloatingOrigin === true;

  const options: ScreenProjectionOptions = {
    viewport: resolveCameraViewport(camera, backingWidth, backingHeight),
    backingWidth,
    backingHeight,
    cssWidth,
    cssHeight,
    worldOrigin: floatingOrigin ? getCameraPosition(camera) : undefined,
  };

  projectWorldToScreenToRef(point, view, viewProjection, options, scratch);

  // `offscreen` already covers behind-camera, negative clip W, and the left/right/top/bottom
  // picture bounds, and it ignores the depth range. So far-away points stay visible.
  const visible = !scratch.behindCamera && !scratch.offscreen;

  return { x: scratch.cssX, y: scratch.cssY, visible };
}
