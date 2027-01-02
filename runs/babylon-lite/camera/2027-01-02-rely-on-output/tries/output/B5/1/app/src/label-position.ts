import {
  getEffectiveAspectRatio,
  getViewMatrix,
  getViewProjectionMatrix,
  projectWorldToScreen,
  type Camera,
} from "@babylonjs/lite";

/**
 * Where a world-space point appears on a canvas, in CSS pixels from the canvas's
 * top-left corner.
 *
 * - `x`, `y`: the projected position. For a point in front of the camera but outside
 *   the picture, these extend past the canvas edge, which suits edge arrows.
 * - `visible`: true only when the point is in front of the camera and inside the
 *   picture. Far-plane clipping is ignored, so distant points can be visible.
 *
 * A point behind the camera is never visible. Its `x`/`y` are whatever the projection
 * yields (not meaningful for an arrow).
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
  const aspect = getEffectiveAspectRatio(camera, backingWidth, backingHeight);
  const viewProjection = getViewProjectionMatrix(camera, aspect);

  // In floating-origin (LWR) mode the view matrix has its translation zeroed, so the
  // point must be measured from the eye. Otherwise the translation is present and no
  // origin is used. When the eye is at the world origin both paths agree.
  const floatingOrigin = view[12] === 0 && view[13] === 0 && view[14] === 0;
  const eye = camera.worldMatrix;

  const projected = projectWorldToScreen(point, view, viewProjection, {
    viewport: { x: 0, y: 0, width: backingWidth, height: backingHeight },
    backingWidth,
    backingHeight,
    ...(floatingOrigin ? { worldOrigin: { x: eye[12], y: eye[13], z: eye[14] } } : {}),
  });

  // Convert backing pixels to CSS pixels. The canvas may be laid out at a different size.
  const scaleX = (canvas.clientWidth || backingWidth) / backingWidth;
  const scaleY = (canvas.clientHeight || backingHeight) / backingHeight;

  return {
    x: projected.x * scaleX,
    y: projected.y * scaleY,
    // `offscreen` already covers behind-camera and the left/right/top/bottom bounds.
    // `clipped` is deliberately not used: it also trips on far-plane clipping.
    visible: !projected.behindCamera && !projected.offscreen,
  };
}
