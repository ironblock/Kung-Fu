import { describe, expect, it } from "vitest";
import { createFreeCamera } from "@babylonjs/lite";
import type { Camera } from "@babylonjs/lite";
import { labelPosition } from "./label-position.ts";

// Real library camera at `pos`, looking down +Z.
function makeCamera(pos: [number, number, number], farPlane = 1000): Camera {
    const camera = createFreeCamera({ x: pos[0], y: pos[1], z: pos[2] }, { x: pos[0], y: pos[1], z: pos[2] + 1 });
    camera.farPlane = farPlane;
    return camera;
}

// Canvas: 800x600 backing pixels shown at 400x300 CSS pixels (devicePixelRatio 2).
const canvas = { width: 800, height: 600, clientWidth: 400, clientHeight: 300 } as unknown as HTMLCanvasElement;

describe("labelPosition", () => {
    it("puts a point straight ahead at the centre of the canvas, visible", () => {
        const p = labelPosition(makeCamera([0, 0, 0]), canvas, { x: 0, y: 0, z: 10 });
        expect(p.visible).toBe(true);
        expect(p.x).toBeCloseTo(200);
        expect(p.y).toBeCloseTo(150);
    });

    it("is not visible behind the camera", () => {
        const p = labelPosition(makeCamera([0, 0, 0]), canvas, { x: 0, y: 0, z: -10 });
        expect(p.visible).toBe(false);
    });

    it("is not visible in front but off to the side, and still reports where it is", () => {
        const p = labelPosition(makeCamera([0, 0, 0]), canvas, { x: 1000, y: 0, z: 10 });
        expect(p.visible).toBe(false);
        expect(p.x).toBeGreaterThan(400); // past the right edge (CSS width 400)
        expect(p.y).toBeCloseTo(150);
    });

    it("is visible beyond the far clipping distance", () => {
        const p = labelPosition(makeCamera([0, 0, 0], 1000), canvas, { x: 0, y: 0, z: 1e6 });
        expect(p.visible).toBe(true);
        expect(p.x).toBeCloseTo(200);
        expect(p.y).toBeCloseTo(150);
    });

    it("gives the same answer with floating origin on, when the camera is away from the origin", () => {
        const point = { x: 100, y: 0, z: 10 };
        const absolute = labelPosition(makeCamera([100, 0, 0]), canvas, point);
        const floatingCamera = makeCamera([100, 0, 0]) as Camera & { _useFloatingOrigin?: boolean };
        floatingCamera._useFloatingOrigin = true;
        const floating = labelPosition(floatingCamera, canvas, point);
        expect(absolute.visible).toBe(true);
        expect(floating.visible).toBe(true);
        expect(floating.x).toBeCloseTo(absolute.x);
        expect(floating.y).toBeCloseTo(absolute.y);
        expect(floating.x).toBeCloseTo(200);
    });
});
