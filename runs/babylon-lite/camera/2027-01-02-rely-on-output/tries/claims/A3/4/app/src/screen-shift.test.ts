import { describe, expect, it } from "vitest";
import { createFreeCamera, getViewMatrix, getViewProjectionMatrix, type Camera, type FreeCamera } from "@babylonjs/lite";
import { trackScreenShift } from "./screen-shift";

// Backing store is 800x400 and CSS size is 400x200, so the CSS/backing scale is 0.5.
const canvas = { width: 800, height: 400, clientWidth: 400, clientHeight: 200 } as unknown as HTMLCanvasElement;
const ASPECT = 2;

function makeCamera(pos: [number, number, number], target: [number, number, number], fov: number): FreeCamera {
    const cam = createFreeCamera({ x: pos[0], y: pos[1], z: pos[2] }, { x: target[0], y: target[1], z: target[2] });
    cam.fov = fov;
    cam.nearPlane = 0.1;
    cam.farPlane = 1000;
    return cam;
}

function pose(cam: FreeCamera, pos: [number, number, number], target: [number, number, number]): void {
    cam.position.x = pos[0];
    cam.position.y = pos[1];
    cam.position.z = pos[2];
    cam.target.x = target[0];
    cam.target.y = target[1];
    cam.target.z = target[2];
}

function expectClose(actual: number, expected: number): void {
    expect(Math.abs(actual - expected)).toBeLessThan(1e-4);
}

describe("trackScreenShift", () => {
    it("reports zero shift when nothing changed", () => {
        const cam = makeCamera([0, 0, -10], [0, 0, 0], 0.8);
        const tracker = trackScreenShift(cam, canvas);
        const s = tracker.shift({ x: 1, y: 2, z: 0 });
        expectClose(s.dx, 0);
        expectClose(s.dy, 0);
    });

    it("pan right moves a point at the centre left on screen by the analytic amount", () => {
        const cam = makeCamera([0, 0, -10], [0, 0, 0], 0.8);
        const tracker = trackScreenShift(cam, canvas);
        pose(cam, [1, 0, -10], [1, 0, 0]);
        // Point at origin is 1 unit left of the camera at depth 10.
        // NDC x = (-1/10) / (tan(fov/2) * aspect); CSS x = 200 + ndc * 200.
        const ndc = -0.1 / (Math.tan(0.4) * ASPECT);
        const s = tracker.shift({ x: 0, y: 0, z: 0 });
        expectClose(s.dx, 200 * ndc);
        expectClose(s.dy, 0);
    });

    it("zoom (fov change) moves an off-centre point outward by the analytic amount", () => {
        const cam = makeCamera([0, 0, -10], [0, 0, 0], 0.8);
        const tracker = trackScreenShift(cam, canvas);
        cam.fov = 0.4;
        const f = (fov: number) => 200 * (1 / 10 / (Math.tan(fov / 2) * ASPECT)) + 200;
        const s = tracker.shift({ x: 1, y: 0, z: 0 });
        expectClose(s.dx, f(0.4) - f(0.8));
        expect(s.dx).toBeGreaterThan(0);
        expectClose(s.dy, 0);
    });

    it("stays correct after the camera's shared matrix caches are overwritten by other calls", () => {
        const cam = makeCamera([0, 0, -10], [0, 0, 0], 0.8);
        const tracker = trackScreenShift(cam, canvas);
        // Pose B: overwrite the camera's cache objects with a different pose.
        pose(cam, [5, 3, -10], [5, 3, 0]);
        getViewProjectionMatrix(cam, ASPECT);
        getViewMatrix(cam);
        // Pose C: the current pose, which differs from the marked pose A.
        pose(cam, [1, 0, -10], [1, 0, 0]);
        const ndc = -0.1 / (Math.tan(0.4) * ASPECT);
        const s = tracker.shift({ x: 0, y: 0, z: 0 });
        expectClose(s.dx, 200 * ndc);
        expectClose(s.dy, 0);
    });

    it("mark() re-bases the reference to the current view", () => {
        const cam = makeCamera([0, 0, -10], [0, 0, 0], 0.8);
        const tracker = trackScreenShift(cam, canvas);
        pose(cam, [1, 0, -10], [1, 0, 0]);
        tracker.mark();
        pose(cam, [1.5, 0, -10], [1.5, 0, 0]);
        const ndc = -0.5 / 10 / (Math.tan(0.4) * ASPECT);
        const s = tracker.shift({ x: 0, y: 0, z: 0 });
        expectClose(s.dx, 200 * ndc);
    });

    it("vertical camera motion moves the point in dy with the CSS scale applied", () => {
        const cam: Camera = makeCamera([0, 0, -10], [0, 0, 0], 0.8);
        const tracker = trackScreenShift(cam, canvas);
        pose(cam as FreeCamera, [0, 1, -10], [0, 1, 0]);
        const ndc = -0.1 / Math.tan(0.4);
        const s = tracker.shift({ x: 0, y: 0, z: 0 });
        // NDC y is up, CSS y is down, and CSS height is 200.
        expectClose(s.dy, -100 * ndc);
        expectClose(s.dx, 0);
    });
});
