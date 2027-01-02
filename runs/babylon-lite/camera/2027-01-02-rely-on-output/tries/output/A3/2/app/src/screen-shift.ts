import {
  getCameraPosition,
  getEffectiveAspectRatio,
  getViewProjectionMatrix,
  type Camera,
} from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };

export interface ShiftTracker {
  mark(): void;
  shift(point: Vec): { dx: number; dy: number };
}

/** Frozen copy of what the camera looked like at one moment. */
interface Snapshot {
  /** View-projection, column-major, copied out of the library's cache. */
  vp: Float64Array;
  /** World point the matrices are relative to: the camera position under
   *  floating origin (the view translation is dropped), otherwise zero. */
  origin: Vec;
  /** Canvas size in CSS pixels when the snapshot was taken. */
  cssWidth: number;
  cssHeight: number;
}

/** Floating-origin flag is set by the scene on the camera; not part of the public `Camera` type. */
type FloatingOriginCamera = Camera & { _useFloatingOrigin?: boolean };

export function trackScreenShift(camera: Camera, canvas: HTMLCanvasElement): ShiftTracker {
  function capture(): Snapshot {
    // Same aspect the renderer requests for the canvas (no viewport override here).
    const aspect = getEffectiveAspectRatio(camera, canvas.width, canvas.height);
    // getViewProjectionMatrix returns a live cache buffer; copy it so later camera
    // changes don't overwrite the marked state.
    const live = getViewProjectionMatrix(camera, aspect);
    const vp = new Float64Array(16);
    for (let i = 0; i < 16; i++) vp[i] = live[i];

    const origin = (camera as FloatingOriginCamera)._useFloatingOrigin === true
      ? getCameraPosition(camera)
      : { x: 0, y: 0, z: 0 };

    return {
      vp,
      origin: { x: origin.x, y: origin.y, z: origin.z },
      cssWidth: canvas.clientWidth,
      cssHeight: canvas.clientHeight,
    };
  }

  /** Project a world point to CSS pixels (x right, y down) using a snapshot. */
  function toCss(p: Vec, s: Snapshot): { x: number; y: number } {
    const m = s.vp;
    const x = p.x - s.origin.x;
    const y = p.y - s.origin.y;
    const z = p.z - s.origin.z;
    const clipX = x * m[0] + y * m[4] + z * m[8] + m[12];
    const clipY = x * m[1] + y * m[5] + z * m[9] + m[13];
    const clipW = x * m[3] + y * m[7] + z * m[11] + m[15];
    // NDC y is up, screen y is down.
    return {
      x: (clipX / clipW + 1) * 0.5 * s.cssWidth,
      y: (1 - clipY / clipW) * 0.5 * s.cssHeight,
    };
  }

  let marked: Snapshot = capture();

  return {
    mark() {
      marked = capture();
    },
    shift(point) {
      const before = toCss(point, marked);
      const after = toCss(point, capture());
      return { dx: after.x - before.x, dy: after.y - before.y };
    },
  };
}
