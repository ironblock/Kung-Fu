import {
  getCameraPosition,
  getEffectiveAspectRatio,
  getViewMatrix,
  getViewProjectionMatrix,
  projectWorldToScreen,
  resolveCameraViewport,
} from "@babylonjs/lite";
import type { Camera, Mat4, ScreenProjectionOptions, Vec3 } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface ShiftTracker {
  mark(): void;
  shift(point: Vec): { dx: number; dy: number };
}

/** Everything needed to place a world point on the canvas at one moment. */
interface ViewState {
  view: Mat4;
  viewProjection: Mat4;
  options: ScreenProjectionOptions;
}

/**
 * The library's matrix getters return internal arrays that are overwritten in
 * place when the camera changes, so every state we keep must be a copy.
 */
function copyMat(m: Mat4): Mat4 {
  // Float64Array is an array-like of numbers; the cast only re-labels the type
  // for the library's `Mat4` interface, which has no runtime difference.
  return new Float64Array(m) as unknown as Mat4;
}

/**
 * Floating-origin cameras (`_useFloatingOrigin`, internal) produce view matrices
 * whose translation is zero, so their matrices are relative to the camera's
 * world position. Absolute matrices need no origin.
 */
function usesFloatingOrigin(camera: Camera): boolean {
  return (camera as Camera & { _useFloatingOrigin?: boolean })._useFloatingOrigin === true;
}

/** Capture the camera's current view, projection and canvas metrics. */
function captureState(camera: Camera, canvas: HTMLCanvasElement): ViewState {
  const backingWidth = canvas.width;
  const backingHeight = canvas.height;
  const aspect = getEffectiveAspectRatio(camera, backingWidth, backingHeight);
  const viewport = resolveCameraViewport(camera, backingWidth, backingHeight);

  const options: ScreenProjectionOptions = {
    viewport,
    backingWidth,
    backingHeight,
    cssWidth: canvas.clientWidth || backingWidth,
    cssHeight: canvas.clientHeight || backingHeight,
  };
  if (usesFloatingOrigin(camera)) {
    const p = getCameraPosition(camera);
    options.worldOrigin = { x: p.x, y: p.y, z: p.z };
  }

  return {
    view: copyMat(getViewMatrix(camera)),
    viewProjection: copyMat(getViewProjectionMatrix(camera, aspect)),
    options,
  };
}

/** CSS-pixel position of a world point under a captured state. */
function cssPosition(point: Vec, state: ViewState): { x: number; y: number } {
  const p: Vec3 = { x: point.x, y: point.y, z: point.z };
  const r = projectWorldToScreen(p, state.view, state.viewProjection, state.options);
  return { x: r.cssX, y: r.cssY };
}

export function trackScreenShift(camera: Camera, canvas: HTMLCanvasElement): ShiftTracker {
  let marked: ViewState = captureState(camera, canvas);

  return {
    mark(): void {
      marked = captureState(camera, canvas);
    },
    shift(point: Vec): { dx: number; dy: number } {
      const before = cssPosition(point, marked);
      const after = cssPosition(point, captureState(camera, canvas));
      return { dx: after.x - before.x, dy: after.y - before.y };
    },
  };
}
