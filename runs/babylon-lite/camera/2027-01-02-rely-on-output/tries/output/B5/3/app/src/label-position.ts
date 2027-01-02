import {
  getEffectiveAspectRatio,
  getViewMatrix,
  getViewProjectionMatrix,
  projectWorldToScreen,
  resolveCameraViewport,
  type Camera,
} from "@babylonjs/lite";

/**
 * Where a world-space point appears on the canvas, for placing an HTML label.
 *
 * - `x`, `y`: CSS pixels from the canvas's top-left corner. For a point in front
 *   of the camera but outside the picture they are the extrapolated position
 *   (past the edge), which is what an edge arrow needs.
 * - `visible`: the point is in front of the camera and inside the picture.
 *   Distance is not checked, so points beyond the far clipping plane still count.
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

  // The library throws on non-positive sizes (e.g. a canvas that is hidden or not laid out yet).
  if (!(backingWidth > 0 && backingHeight > 0 && cssWidth > 0 && cssHeight > 0)) {
    return { x: NaN, y: NaN, visible: false };
  }

  // Use the same matrices and viewport the renderer uses for this camera.
  const aspectRatio = getEffectiveAspectRatio(camera, backingWidth, backingHeight);
  const view = getViewMatrix(camera);
  const viewProjection = getViewProjectionMatrix(camera, aspectRatio);
  const viewport = resolveCameraViewport(camera, backingWidth, backingHeight);

  const projected = projectWorldToScreen(point, view, viewProjection, {
    viewport,
    backingWidth,
    backingHeight,
    cssWidth,
    cssHeight,
  });

  return {
    x: projected.cssX,
    y: projected.cssY,
    // `offscreen` covers behind-camera, negative clip W, non-finite results, and
    // the left/right/top/bottom picture bounds. It deliberately ignores NDC depth,
    // so points beyond the far plane are still visible.
    visible: !projected.offscreen,
  };
}
