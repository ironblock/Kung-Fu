import { describe, expect, it } from "vitest";
import type { Camera } from "@babylonjs/lite";
import { labelPosition } from "./label-position";

// Camera at the origin, identity orientation: looks down +Z (left-handed).
function makeCamera(overrides: Partial<Camera> = {}): Camera {
    const identity = new Float32Array([
        1, 0, 0, 0,
        0, 1, 0, 0,
        0, 0, 1, 0,
        0, 0, 0, 1,
    ]);
    return {
        fov: 0.8,
        nearPlane: 0.1,
        farPlane: 1000,
        children: [],
        worldMatrix: identity as unknown as Camera["worldMatrix"],
        worldMatrixVersion: 0,
        // Scratch buffers the library writes its cached matrices into.
        _viewCache: new Float32Array(16),
        _projCache: new Float32Array(16),
        _vpCache: new Float32Array(16),
        ...overrides,
    } as Camera;
}

// 400x200 CSS pixels shown on an 800x400 backing store (device pixel ratio 2).
function makeCanvas(): HTMLCanvasElement {
    return { width: 800, height: 400, clientWidth: 400, clientHeight: 200 } as unknown as HTMLCanvasElement;
}

describe("labelPosition", () => {
    it("puts a point straight ahead at the centre of the canvas, visible", () => {
        const r = labelPosition(makeCamera(), makeCanvas(), { x: 0, y: 0, z: 10 });
        expect(r.visible).toBe(true);
        expect(r.x).toBeCloseTo(200, 3);
        expect(r.y).toBeCloseTo(100, 3);
    });

    it("is not visible behind the camera", () => {
        const r = labelPosition(makeCamera(), makeCanvas(), { x: 0, y: 0, z: -10 });
        expect(r.visible).toBe(false);
    });

    it("is visible beyond the far plane", () => {
        const r = labelPosition(makeCamera(), makeCanvas(), { x: 0, y: 0, z: 1e6 });
        expect(r.visible).toBe(true);
        expect(r.x).toBeCloseTo(200, 3);
        expect(r.y).toBeCloseTo(100, 3);
    });

    it("is not visible in front but off to the side, and gives an unclamped position", () => {
        const r = labelPosition(makeCamera(), makeCanvas(), { x: 1000, y: 0, z: 10 });
        expect(r.visible).toBe(false);
        expect(r.x).toBeGreaterThan(400);
        expect(Number.isFinite(r.x)).toBe(true);
    });

    it("is not visible on the camera plane (NaN projection)", () => {
        const r = labelPosition(makeCamera(), makeCanvas(), { x: 0, y: 0, z: 0 });
        expect(r.visible).toBe(false);
    });
});
