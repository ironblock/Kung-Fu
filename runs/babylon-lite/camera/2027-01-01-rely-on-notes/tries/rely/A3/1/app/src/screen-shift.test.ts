import { describe, expect, it } from "vitest";
import { createFreeCamera } from "@babylonjs/lite";
import { trackScreenShift } from "./screen-shift";

// Canvas: 800x600 backing pixels shown at 400x300 CSS pixels.
function makeCanvas(): HTMLCanvasElement {
    return {
        width: 800,
        height: 600,
        getBoundingClientRect: () => ({ width: 400, height: 300 }),
    } as unknown as HTMLCanvasElement;
}

// Independent pinhole model: camera looks down +z from (cx, cy, cz), fov is vertical.
// Returns the CSS pixel position of the world point p.
function expectedCss(cam: { x: number; y: number; z: number }, fov: number, p: { x: number; y: number; z: number }) {
    const depth = p.z - cam.z;
    const tanHalf = Math.tan(fov / 2);
    const aspect = 800 / 600;
    const ndcX = (p.x - cam.x) / depth / (tanHalf * aspect);
    const ndcY = (p.y - cam.y) / depth / tanHalf;
    return { x: 200 + ndcX * 200, y: 150 - ndcY * 150 };
}

// Slide the camera sideways (x, y) with its orientation fixed: move target with position.
// Moving only `position` would also re-aim a look-at camera, which the pinhole model does not cover.
function slide(cam: ReturnType<typeof createFreeCamera>, x: number, y: number) {
    cam.position.x = x;
    cam.target.x = x;
    cam.position.y = y;
    cam.target.y = y;
}

describe("trackScreenShift", () => {
    it("reports zero shift when the camera has not changed", () => {
        const cam = createFreeCamera({ x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 });
        const tracker = trackScreenShift(cam, makeCanvas());
        expect(tracker.shift({ x: 1, y: 2, z: 0 })).toEqual({ dx: 0, dy: 0 });
    });

    it("moving the camera right moves the picture left, and moving it up moves the picture down", () => {
        const cam = createFreeCamera({ x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 });
        const tracker = trackScreenShift(cam, makeCanvas());
        slide(cam, 1, 0.5);
        const p = { x: 0, y: 0, z: 0 };
        const shift = tracker.shift(p);
        const before = expectedCss({ x: 0, y: 0, z: -10 }, cam.fov, p);
        const after = expectedCss({ x: 1, y: 0.5, z: -10 }, cam.fov, p);
        expect(shift.dx).toBeCloseTo(after.x - before.x, 3);
        expect(shift.dy).toBeCloseTo(after.y - before.y, 3);
        expect(shift.dx).toBeLessThan(0);
        expect(shift.dy).toBeGreaterThan(0);
    });

    it("measures a fov change (zoom) against the pinhole model", () => {
        const cam = createFreeCamera({ x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 });
        const tracker = trackScreenShift(cam, makeCanvas());
        const p = { x: 2, y: 1, z: 0 };
        const oldFov = cam.fov;
        cam.fov = 0.5;
        const shift = tracker.shift(p);
        const before = expectedCss({ x: 0, y: 0, z: -10 }, oldFov, p);
        const after = expectedCss({ x: 0, y: 0, z: -10 }, 0.5, p);
        expect(shift.dx).toBeCloseTo(after.x - before.x, 3);
        expect(shift.dy).toBeCloseTo(after.y - before.y, 3);
        expect(shift.dx).not.toBe(0);
    });

    it("mark() resets the reference to the current view", () => {
        const cam = createFreeCamera({ x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 });
        const tracker = trackScreenShift(cam, makeCanvas());
        const p = { x: 0.5, y: 0, z: 0 };
        slide(cam, 1, 0);
        expect(tracker.shift(p).dx).not.toBe(0);
        tracker.mark();
        expect(tracker.shift(p)).toEqual({ dx: 0, dy: 0 });
        slide(cam, 2, 0);
        const shift = tracker.shift(p);
        const before = expectedCss({ x: 1, y: 0, z: -10 }, cam.fov, p);
        const after = expectedCss({ x: 2, y: 0, z: -10 }, cam.fov, p);
        expect(shift.dx).toBeCloseTo(after.x - before.x, 3);
    });

    it("gives the same shift with the floating-origin flag set", () => {
        const plain = createFreeCamera({ x: 100, y: 0, z: -10 }, { x: 100, y: 0, z: 0 });
        const fo = createFreeCamera({ x: 100, y: 0, z: -10 }, { x: 100, y: 0, z: 0 });
        (fo as unknown as { _useFloatingOrigin: boolean })._useFloatingOrigin = true;
        const trackPlain = trackScreenShift(plain, makeCanvas());
        const trackFo = trackScreenShift(fo, makeCanvas());
        slide(plain, 101, 0.25);
        slide(fo, 101, 0.25);
        const p = { x: 100.5, y: 0.25, z: 0 };
        const a = trackPlain.shift(p);
        const b = trackFo.shift(p);
        // Coordinates near 100 lose some float32 precision in the plain path, hence the loose tolerance.
        expect(b.dx).toBeCloseTo(a.dx, 2);
        expect(b.dy).toBeCloseTo(a.dy, 2);
        expect(a.dx).not.toBe(0);
    });
});
