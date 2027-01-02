import { describe, expect, it } from "vitest";
import { createFreeCamera } from "@babylonjs/lite";
import { labelPosition } from "./label-position.ts";

// Backing store 200x100 shown at 100x50 CSS pixels (devicePixelRatio 2).
function fakeCanvas(): HTMLCanvasElement {
    return { width: 200, height: 100, clientWidth: 100, clientHeight: 50 } as unknown as HTMLCanvasElement;
}

function makeCamera(position = { x: 0, y: 0, z: -10 }, target = { x: 0, y: 0, z: 0 }) {
    const camera = createFreeCamera(position, target);
    camera.fov = 0.8;
    camera.nearPlane = 0.1;
    camera.farPlane = 100;
    return camera;
}

describe("labelPosition", () => {
    it("places the look-at point at the centre of the canvas in CSS pixels", () => {
        const p = labelPosition(makeCamera(), fakeCanvas(), { x: 0, y: 0, z: 0 });
        expect(p.visible).toBe(true);
        expect(p.x).toBeCloseTo(50, 6);
        expect(p.y).toBeCloseTo(25, 6);
    });

    it("treats a point behind the camera as not visible", () => {
        const p = labelPosition(makeCamera(), fakeCanvas(), { x: 0, y: 0, z: -20 });
        expect(p.visible).toBe(false);
    });

    it("treats a point beyond the far plane but in frame as visible", () => {
        const p = labelPosition(makeCamera(), fakeCanvas(), { x: 0, y: 0, z: 200 });
        expect(p.visible).toBe(true);
        expect(p.x).toBeCloseTo(50, 6);
        expect(p.y).toBeCloseTo(25, 6);
    });

    it("returns an off-screen point past the right edge, not visible", () => {
        const p = labelPosition(makeCamera(), fakeCanvas(), { x: 50, y: 0, z: 0 });
        expect(p.visible).toBe(false);
        expect(p.x).toBeGreaterThan(100);
    });

    it("returns an off-screen point past the top edge, not visible", () => {
        const p = labelPosition(makeCamera(), fakeCanvas(), { x: 0, y: 50, z: 0 });
        expect(p.visible).toBe(false);
        expect(p.y).toBeLessThan(0);
    });

    it("uses the floating-origin frame when the camera has one", () => {
        const camera = makeCamera({ x: 1000, y: 0, z: -10 }, { x: 1000, y: 0, z: 0 });
        camera._useFloatingOrigin = true;
        const p = labelPosition(camera, fakeCanvas(), { x: 1000, y: 0, z: 0 });
        expect(p.visible).toBe(true);
        expect(p.x).toBeCloseTo(50, 6);
        expect(p.y).toBeCloseTo(25, 6);
    });
});
