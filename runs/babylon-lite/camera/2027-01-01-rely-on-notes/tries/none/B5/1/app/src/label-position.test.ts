import { describe, expect, it } from "vitest";
import { createFreeCamera, createArcRotateCamera } from "@babylonjs/lite";
import { labelPosition } from "./label-position";

// Only width, height and the laid-out CSS size are read from the canvas.
function fakeCanvas(width: number, height: number, clientWidth = width, clientHeight = height): HTMLCanvasElement {
    return { width, height, clientWidth, clientHeight } as unknown as HTMLCanvasElement;
}

describe("labelPosition", () => {
    // Left-handed: the camera at z = -10 looks down +Z toward the origin.
    const camera = createFreeCamera({ x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 });

    it("puts the look-at point at the canvas centre and marks it visible", () => {
        const p = labelPosition(camera, fakeCanvas(800, 600), { x: 0, y: 0, z: 0 });
        expect(p.visible).toBe(true);
        expect(p.x).toBeCloseTo(400, 3);
        expect(p.y).toBeCloseTo(300, 3);
    });

    it("treats points beyond the far clipping distance as visible", () => {
        const far = camera.farPlane * 10;
        const p = labelPosition(camera, fakeCanvas(800, 600), { x: 0, y: 0, z: far - 10 });
        expect(p.visible).toBe(true);
        expect(p.x).toBeCloseTo(400, 3);
        expect(p.y).toBeCloseTo(300, 3);
    });

    it("reports in-front points outside the picture as not visible, with an off-edge position", () => {
        const p = labelPosition(camera, fakeCanvas(800, 600), { x: 100, y: 0, z: 0 });
        expect(p.visible).toBe(false);
        expect(p.x).toBeGreaterThan(800);
        expect(p.y).toBeCloseTo(300, 3);
    });

    it("never reports points behind the camera as visible", () => {
        const p = labelPosition(camera, fakeCanvas(800, 600), { x: 0, y: 0, z: -20 });
        expect(p.visible).toBe(false);
    });

    it("converts backing pixels to CSS pixels", () => {
        // Backing store is 2x the laid-out size (devicePixelRatio 2).
        const p = labelPosition(camera, fakeCanvas(800, 600, 400, 300), { x: 0, y: 0, z: 0 });
        expect(p.x).toBeCloseTo(200, 3);
        expect(p.y).toBeCloseTo(150, 3);
    });

    it("handles floating-origin cameras, whose view matrix has no translation", () => {
        const fo = createFreeCamera({ x: 100000, y: 0, z: 99990 }, { x: 100000, y: 0, z: 100000 });
        (fo as typeof fo & { _useFloatingOrigin?: boolean })._useFloatingOrigin = true;
        const centre = labelPosition(fo, fakeCanvas(800, 600), { x: 100000, y: 0, z: 100000 });
        expect(centre.visible).toBe(true);
        expect(centre.x).toBeCloseTo(400, 2);
        expect(centre.y).toBeCloseTo(300, 2);
        const off = labelPosition(fo, fakeCanvas(800, 600), { x: 100100, y: 0, z: 100000 });
        expect(off.visible).toBe(false);
    });

    it("works with an orbiting camera as well", () => {
        const orbit = createArcRotateCamera(0, Math.PI / 2, 50, { x: 0, y: 0, z: 0 });
        const p = labelPosition(orbit, fakeCanvas(640, 480), { x: 0, y: 0, z: 0 });
        expect(p.visible).toBe(true);
        expect(p.x).toBeCloseTo(320, 2);
        expect(p.y).toBeCloseTo(240, 2);
    });
});
