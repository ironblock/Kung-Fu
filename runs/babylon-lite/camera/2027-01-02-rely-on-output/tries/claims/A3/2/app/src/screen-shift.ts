import { getProjectionMatrix, getViewMatrix } from "@babylonjs/lite";
import type { Camera } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };
export interface ShiftTracker { mark(): void; shift(point: Vec): { dx: number; dy: number } }

/**
 * Tracks how far the screen picture of a world-space point moves as the camera changes.
 *
 * The library's camera getters return their own cache objects, which are overwritten in
 * place on the next call after a pose, fov, plane, ortho or aspect change. So every matrix
 * is copied into our own storage immediately after it is read; nothing here keeps a
 * reference to a library-owned matrix.
 */
export function trackScreenShift(camera: Camera, canvas: HTMLCanvasElement): ShiftTracker {
  // Snapshot taken by mark(): view and projection as they were at that moment.
  const markedView = new Float64Array(16);
  const markedProj = new Float64Array(16);
  // Scratch storage for the camera's current state, reused on every shift() call.
  const nowView = new Float64Array(16);
  const nowProj = new Float64Array(16);

  function aspect(): number {
    // The camera renders to the whole canvas, so the aspect is the canvas backing-store ratio.
    // Fall back to the CSS box if the backing store has not been sized yet.
    const w = canvas.width > 0 ? canvas.width : canvas.clientWidth;
    const h = canvas.height > 0 ? canvas.height : canvas.clientHeight;
    return w / h;
  }

  function snapshot(view: Float64Array, proj: Float64Array): void {
    const v = getViewMatrix(camera);
    for (let i = 0; i < 16; i++) view[i] = v[i];
    // Read after the view copy; this call does not touch the view cache.
    const p = getProjectionMatrix(camera, aspect());
    for (let i = 0; i < 16; i++) proj[i] = p[i];
  }

  // Project a world point to CSS pixels with column-major view and projection matrices:
  // element (row r, column c) is m[c * 4 + r]. The camera covers the full canvas, so NDC
  // maps to the full CSS box, with y pointing down.
  function project(view: Float64Array, proj: Float64Array, p: Vec, cssW: number, cssH: number): { x: number; y: number } {
    const vx = view[0] * p.x + view[4] * p.y + view[8] * p.z + view[12];
    const vy = view[1] * p.x + view[5] * p.y + view[9] * p.z + view[13];
    const vz = view[2] * p.x + view[6] * p.y + view[10] * p.z + view[14];
    const vw = view[3] * p.x + view[7] * p.y + view[11] * p.z + view[15];
    const cx = proj[0] * vx + proj[4] * vy + proj[8] * vz + proj[12] * vw;
    const cy = proj[1] * vx + proj[5] * vy + proj[9] * vz + proj[13] * vw;
    const cw = proj[3] * vx + proj[7] * vy + proj[11] * vz + proj[15] * vw;
    return {
      x: ((cx / cw) + 1) * 0.5 * cssW,
      y: (1 - cy / cw) * 0.5 * cssH,
    };
  }

  snapshot(markedView, markedProj);

  return {
    mark(): void {
      snapshot(markedView, markedProj);
    },
    shift(point: Vec): { dx: number; dy: number } {
      snapshot(nowView, nowProj);
      // Both positions use the current CSS size, so a canvas resize between calls does not
      // look like camera motion.
      const cssW = canvas.clientWidth;
      const cssH = canvas.clientHeight;
      const before = project(markedView, markedProj, point, cssW, cssH);
      const after = project(nowView, nowProj, point, cssW, cssH);
      return { dx: after.x - before.x, dy: after.y - before.y };
    },
  };
}
