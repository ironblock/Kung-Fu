import {
    getEffectiveAspectRatio,
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreen,
    resolveCameraViewport,
} from "@babylonjs/lite";
import type { Camera, Vec3 } from "@babylonjs/lite";

/**
 * Where a world-space point should be drawn as an HTML label over the canvas.
 *
 * `x` / `y` are CSS pixels from the canvas's top-left corner. They are not clamped,
 * so a point outside the picture still gives its extrapolated position (useful for
 * edge arrows). `visible` is true when the point is in front of the camera and inside
 * the picture, regardless of distance past the far clipping plane. A point behind the
 * camera is never visible.
 */
export function labelPosition(
    camera: Camera,
    canvas: HTMLCanvasElement,
    point: { x: number; y: number; z: number },
): { x: number; y: number; visible: boolean } {
    const backingWidth = canvas.width;
    const backingHeight = canvas.height;

    const view = getViewMatrix(camera);
    const aspect = getEffectiveAspectRatio(camera, backingWidth, backingHeight);
    const viewProjection = getViewProjectionMatrix(camera, aspect);
    const viewport = resolveCameraViewport(camera, backingWidth, backingHeight);

    const world: Vec3 = { x: point.x, y: point.y, z: point.z };
    const result = projectWorldToScreen(world, view, viewProjection, {
        viewport,
        backingWidth,
        backingHeight,
        cssWidth: canvas.clientWidth,
        cssHeight: canvas.clientHeight,
    });

    // `behindCamera` also covers the on-camera-plane case, where perspective
    // projection gives NaN. `offscreen` covers points outside the viewport rectangle.
    // Far-plane clipping is deliberately ignored: distant terrain still counts.
    const visible = !result.behindCamera && !result.offscreen;

    return { x: result.cssX, y: result.cssY, visible };
}
