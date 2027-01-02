import { describe, expect, it } from "vitest";
import type { Camera } from "@babylonjs/lite";
import { labelPosition } from "./label-position";

function makeCamera(x = 0, y = 0, z = 0, floatingOrigin = false): Camera {
    const worldMatrix = new Float32Array([
        1, 0, 0, 0,
        0, 1, 0, 0,
        0, 0, 1, 0,
        x, y, z, 1,
    ]);
    return {
        fov: 0.8,
        nearPlane: 0.1,
        farPlane: 1000,
        children: [],
        worldMatrix,
        worldMatrixVersion: 1,
        _useFloatingOrigin: floatingOrigin,
        // Scratch buffers the library writes into (real cameras allocate these).
        _viewCache: new Float32Array(16),
        _projCache: new Float32Array(16),
        _vpCache: new Float32Array(16),
    } as unknown as Camera;
}

// Backing store 200x100, displayed at 400x200 CSS pixels (scale 2).
const canvas = { width: 200, height: 100, clientWidth: 400, clientHeight: 200 } as unknown as HTMLCanvasElement;

describe("labelPosition", () => {
    it("places a point straight ahead at the canvas centre", () => {
        const p = labelPosition(makeCamera(), canvas, { x: 0, y: 0, z: 10 });
        expect(p.visible).toBe(true);
        expect(p.x).toBeCloseTo(200);
        expect(p.y).toBeCloseTo(100);
    });

    it("never reports a point behind the camera as visible", () => {
        const p = labelPosition(makeCamera(), canvas, { x: 0, y: 0, z: -10 });
        expect(p.visible).toBe(false);
    });

    it("treats a point beyond the far plane but in frame as visible", () => {
        const p = labelPosition(makeCamera(), canvas, { x: 0, y: 0, z: 5000 });
        expect(p.visible).toBe(true);
        expect(p.x).toBeCloseTo(200);
        expect(p.y).toBeCloseTo(100);
    });

    it("reports an in-front point outside the picture as not visible, with an off-edge position", () => {
        const p = labelPosition(makeCamera(), canvas, { x: 100, y: 0, z: 10 });
        expect(p.visible).toBe(false);
        expect(p.x).toBeGreaterThan(400);
        expect(p.y).toBeCloseTo(100);
    });

    it("uses CSS pixels, not backing pixels", () => {
        const p = labelPosition(makeCamera(), canvas, { x: 0, y: 0, z: 10 });
        expect(p.x).toBeCloseTo(200); // CSS centre (400 / 2); backing centre would be 100
    });

    it("honours a floating-origin camera by subtracting its position", () => {
        const p = labelPosition(makeCamera(1000, 0, 0, true), canvas, { x: 1000, y: 0, z: 10 });
        expect(p.visible).toBe(true);
        expect(p.x).toBeCloseTo(200);
        expect(p.y).toBeCloseTo(100);
    });
});
