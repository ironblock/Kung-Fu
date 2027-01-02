import {
  getEffectiveAspectRatio,
  getViewMatrix,
  getViewProjectionMatrix,
  projectWorldToScreen,
  resolveCameraViewport,
} from "@babylonjs/lite";
import type { Camera } from "@babylonjs/lite";

/**
 * Where a world-space point appears over the canvas, in CSS pixels from the
 * canvas's top-left corner.
 *
 * `visible` is true when the point is in front of the camera, inside the
 * picture, and not closer than the near plane. Points beyond the far plane
 * still count as visible. `x`/`y` are extrapolated past the edges for
 * off-screen points, so they can be used to place an edge arrow.
 */
export function labelPosition(
  camera: Camera,
  canvas: HTMLCanvasElement,
  point: { x: number; y: number; z: number },
): { x: number; y: number; visible: boolean } {
  const backingWidth = canvas.width;
  const backingHeight = canvas.height;

  const aspect = getEffectiveAspectRatio(camera, backingWidth, backingHeight);
  const view = getViewMatrix(camera);
  const viewProjection = getViewProjectionMatrix(camera, aspect);
  const viewport = resolveCameraViewport(camera, backingWidth, backingHeight);

  // Under floating origin the view matrix has no translation, so points must
  // be made relative to the camera position. Otherwise the view matrix already
  // carries the translation and no origin is needed.
  const floatingOrigin =
    (camera as Camera & { _useFloatingOrigin?: boolean })._useFloatingOrigin === true;
  const worldOrigin = floatingOrigin
    ? { x: camera.worldMatrix[12], y: camera.worldMatrix[13], z: camera.worldMatrix[14] }
    : undefined;

  // Map backing pixels to CSS pixels when the canvas has a laid-out size.
  const rect = canvas.getBoundingClientRect();
  const hasCssSize = rect.width > 0 && rect.height > 0;

  const result = projectWorldToScreen(point, view, viewProjection, {
    viewport,
    backingWidth,
    backingHeight,
    worldOrigin,
    ...(hasCssSize ? { cssWidth: rect.width, cssHeight: rect.height } : {}),
  });

  // `offscreen` already covers behind-camera points, negative clip W, and any
  // NDC x/y outside the viewport. `clipped` is deliberately not used: it also
  // fires beyond the far plane, and those points must stay visible.
  // With reverse-Z, NDC z is 1 at the near plane and 0 at the far plane, so
  // z > 1 means the point is closer than the near plane and is not drawn.
  const visible = !result.behindCamera && !result.offscreen && result.z <= 1;

  return {
    x: result.cssX,
    y: result.cssY,
    visible,
  };
}
