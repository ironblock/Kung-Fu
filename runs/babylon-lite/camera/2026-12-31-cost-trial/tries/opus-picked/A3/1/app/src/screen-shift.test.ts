import { describe, expect, it } from "vitest";
import {
    createArcRotateCamera,
    createFreeCamera,
    enableOrthographicCamera,
    getEffectiveAspectRatio,
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreen,
    resolveCameraViewport,
} from "@babylonjs/lite";
import type { Camera } from "@babylonjs/lite";
import { trackScreenShift } from "./screen-shift.ts";

// Backing store 1600x1200 displayed at 800x600 CSS pixels (devicePixelRatio 2).
const canvas = { width: 1600, height: 1200, clientWidth: 800, clientHeight: 600 } as HTMLCanvasElement;

/** Reference: where the library's own helper puts the point right now, in CSS pixels. */
function cssPos(camera: Camera, p: { x: number; y: number; z: number }) {
    const aspect = getEffectiveAspectRatio(camera, canvas.width, canvas.height);
    const r = projectWorldToScreen(p, getViewMatrix(camera), getViewProjectionMatrix(camera, aspect), {
        viewport: resolveCameraViewport(camera, canvas.width, canvas.height),
        backingWidth: canvas.width,
        backingHeight: canvas.height,
        cssWidth: canvas.clientWidth,
        cssHeight: canvas.clientHeight,
    });
    return { x: r.cssX, y: r.cssY };
}

const P = { x: 1, y: 0.5, z: 3 };

describe("trackScreenShift", () => {
    it("is zero when nothing changed", () => {
        const cam = createFreeCamera({ x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 });
        const t = trackScreenShift(cam, canvas);
        expect(t.shift(P)).toEqual({ dx: 0, dy: 0 });
    });

    it("tracks camera movement, rotation and fov zoom", () => {
        const cam = createFreeCamera({ x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 });
        const before = cssPos(cam, P);
        const t = trackScreenShift(cam, canvas);
        cam.position.x = 2;
        cam.target.y = 1;
        cam.fov = 0.4;
        const after = cssPos(cam, P);
        const s = t.shift(P);
        expect(s.dx).toBeCloseTo(after.x - before.x, 3);
        expect(s.dy).toBeCloseTo(after.y - before.y, 3);
        expect(Math.abs(s.dx)).toBeGreaterThan(1);
    });

    it("moving the camera right moves the picture left; tilting up moves it down", () => {
        const cam = createFreeCamera({ x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 });
        const t = trackScreenShift(cam, canvas);
        cam.position.x = 1;
        cam.target.x = 1;
        expect(t.shift({ x: 0, y: 0, z: 0 }).dx).toBeLessThan(0);
        t.mark();
        cam.target.y = 2;
        expect(t.shift({ x: 0, y: 0, z: 0 }).dy).toBeGreaterThan(0);
    });

    it("fov-only zoom scales offsets from the centre", () => {
        const cam = createArcRotateCamera(0.3, 1.2, 8, { x: 0, y: 0, z: 0 });
        const t = trackScreenShift(cam, canvas);
        const before = cssPos(cam, P);
        const oldFov = cam.fov;
        cam.fov = oldFov / 2;
        const s = t.shift(P);
        const k = Math.tan(oldFov / 2) / Math.tan(cam.fov / 2);
        expect(s.dx).toBeCloseTo((before.x - 400) * (k - 1), 3);
        expect(s.dy).toBeCloseTo((before.y - 300) * (k - 1), 3);
    });

    it("mark() resets the reference", () => {
        const cam = createFreeCamera({ x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 });
        const t = trackScreenShift(cam, canvas);
        cam.position.y = 3;
        t.mark();
        expect(t.shift(P)).toEqual({ dx: 0, dy: 0 });
        cam.position.y = 4;
        const s = t.shift(P);
        expect(s.dy).not.toBe(0);
    });

    it("works for orthographic zoom", () => {
        const cam = createFreeCamera({ x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 });
        const ortho = enableOrthographicCamera(cam, { halfHeight: 5 });
        const t = trackScreenShift(cam, canvas);
        ortho.halfHeight = 2.5;
        // y=0.5 is 30 CSS px above centre at halfHeight 5, 60 px at 2.5.
        expect(t.shift(P).dy).toBeCloseTo(-30, 3);
        expect(t.shift(P).dx).toBeCloseTo(60, 3);
    });
});
