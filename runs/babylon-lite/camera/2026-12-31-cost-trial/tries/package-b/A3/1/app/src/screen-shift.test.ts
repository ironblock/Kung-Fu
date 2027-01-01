import { describe, expect, it } from "vitest";
import { createFreeCamera } from "@babylonjs/lite";
import { trackScreenShift } from "./screen-shift";

const BACKING_W = 800;
const BACKING_H = 400;

function canvas(cssW = BACKING_W, cssH = BACKING_H): HTMLCanvasElement {
    return {
        width: BACKING_W,
        height: BACKING_H,
        getBoundingClientRect: () => ({ width: cssW, height: cssH }),
    } as unknown as HTMLCanvasElement;
}

// Babylon's fov is vertical, so the focal length in pixels is (H / 2) / tan(fov / 2).
const focal = (fov: number) => BACKING_H / 2 / Math.tan(fov / 2);

// The camera sits away from the world origin, so the floating-origin and plain paths differ in their
// matrices but must agree on the answer.
const BASE = { x: 100, y: 50, z: 200 };

function makeCamera(floatingOrigin: boolean) {
    const cam = createFreeCamera({ ...BASE }, { x: BASE.x, y: BASE.y, z: BASE.z + 1 });
    if (floatingOrigin) (cam as unknown as { _useFloatingOrigin: boolean })._useFloatingOrigin = true;
    return cam;
}

function moveRight(cam: ReturnType<typeof makeCamera>, d: number) {
    cam.position.x += d;
    cam.target.x += d;
}

describe.each([false, true])("trackScreenShift (floating origin: %s)", (floatingOrigin) => {
    const point = { x: BASE.x, y: BASE.y, z: BASE.z + 10 };

    it("reports no shift when the camera has not changed", () => {
        const cam = makeCamera(floatingOrigin);
        const tracker = trackScreenShift(cam, canvas());
        const { dx, dy } = tracker.shift(point);
        expect(dx).toBeCloseTo(0, 6);
        expect(dy).toBeCloseTo(0, 6);
    });

    it("moves the picture left when the camera moves right", () => {
        const cam = makeCamera(floatingOrigin);
        const tracker = trackScreenShift(cam, canvas());
        moveRight(cam, 0.5);
        const { dx, dy } = tracker.shift(point);
        expect(dx).toBeCloseTo(-focal(0.8) * 0.5 / 10, 3);
        expect(dy).toBeCloseTo(0, 6);
    });

    it("measures from the last mark, not from creation", () => {
        const cam = makeCamera(floatingOrigin);
        const tracker = trackScreenShift(cam, canvas());
        moveRight(cam, 0.5);
        tracker.mark();
        moveRight(cam, 0.25);
        const { dx, dy } = tracker.shift(point);
        expect(dx).toBeCloseTo(-focal(0.8) * 0.25 / 10, 3);
        expect(dy).toBeCloseTo(0, 6);
    });

    it("keeps a centred point still when the field of view changes", () => {
        const cam = makeCamera(floatingOrigin);
        const tracker = trackScreenShift(cam, canvas());
        cam.fov = 0.4;
        const { dx, dy } = tracker.shift(point);
        expect(dx).toBeCloseTo(0, 6);
        expect(dy).toBeCloseTo(0, 6);
    });

    it("moves an off-axis point outward when the field of view narrows", () => {
        const cam = makeCamera(floatingOrigin);
        const off = { x: BASE.x + 1, y: BASE.y + 0.5, z: BASE.z + 5 };
        const tracker = trackScreenShift(cam, canvas());
        cam.fov = 0.4;
        const df = focal(0.4) - focal(0.8);
        const { dx, dy } = tracker.shift(off);
        expect(dx).toBeCloseTo(df * 1 / 5, 3);
        // Screen y grows downward, so a point above the axis moves up (dy < 0) as it spreads out.
        expect(dy).toBeCloseTo(-df * 0.5 / 5, 3);
    });

    it("scales the result to CSS pixels", () => {
        const cam = makeCamera(floatingOrigin);
        const tracker = trackScreenShift(cam, canvas(BACKING_W / 2, BACKING_H / 2));
        moveRight(cam, 0.5);
        const { dx } = tracker.shift(point);
        expect(dx).toBeCloseTo(-0.5 * focal(0.8) * 0.5 / 10, 3);
    });

    it("returns NaN when the canvas has no CSS size", () => {
        const cam = makeCamera(floatingOrigin);
        const tracker = trackScreenShift(cam, canvas(0, 0));
        const { dx, dy } = tracker.shift(point);
        expect(Number.isNaN(dx)).toBe(true);
        expect(Number.isNaN(dy)).toBe(true);
    });
});

describe("trackScreenShift floating-origin agreement", () => {
    it("gives the same shifts with and without floating origin", () => {
        const plain = makeCamera(false);
        const fo = makeCamera(true);
        const a = trackScreenShift(plain, canvas());
        const b = trackScreenShift(fo, canvas());
        const point = { x: BASE.x + 2, y: BASE.y - 1, z: BASE.z + 20 };
        for (const cam of [plain, fo]) {
            moveRight(cam, 1.5);
            cam.fov = 0.6;
        }
        const sa = a.shift(point);
        const sb = b.shift(point);
        expect(sb.dx).toBeCloseTo(sa.dx, 4);
        expect(sb.dy).toBeCloseTo(sa.dy, 4);
    });
});
