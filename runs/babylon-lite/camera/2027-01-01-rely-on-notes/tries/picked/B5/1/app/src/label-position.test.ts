import { describe, expect, it } from "vitest";
import type { Camera } from "@babylonjs/lite";
import { labelPosition } from "./label-position.ts";

// Camera at the origin looking down +Z (identity world matrix), fov 90 degrees.
function makeCamera(overrides: Partial<Camera> = {}): Camera {
    const worldMatrix = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    return {
        fov: Math.PI / 2,
        nearPlane: 0.1,
        farPlane: 100,
        children: [],
        worldMatrix: worldMatrix as unknown as Camera["worldMatrix"],
        worldMatrixVersion: 1,
        // Scratch buffers the library's own cameras allocate for their matrix caches.
        _viewCache: new Float32Array(16),
        _projCache: new Float32Array(16),
        _vpCache: new Float32Array(16),
        ...overrides,
    } as Camera;
}

function makeCanvas(backingWidth: number, backingHeight: number, cssWidth = backingWidth, cssHeight = backingHeight): HTMLCanvasElement {
    return { width: backingWidth, height: backingHeight, clientWidth: cssWidth, clientHeight: cssHeight } as unknown as HTMLCanvasElement;
}

describe("labelPosition", () => {
    it("puts a point straight ahead at the canvas centre, visible", () => {
        const p = labelPosition(makeCamera(), makeCanvas(800, 400), { x: 0, y: 0, z: 10 });
        expect(p.visible).toBe(true);
        expect(p.x).toBeCloseTo(400);
        expect(p.y).toBeCloseTo(200);
    });

    it("reports points beyond the far plane as visible", () => {
        const p = labelPosition(makeCamera({ farPlane: 100 }), makeCanvas(800, 400), { x: 0, y: 0, z: 5000 });
        expect(p.visible).toBe(true);
        expect(p.x).toBeCloseTo(400);
    });

    it("never reports a point behind the camera as visible", () => {
        const p = labelPosition(makeCamera(), makeCanvas(800, 400), { x: 0, y: 0, z: -10 });
        expect(p.visible).toBe(false);
    });

    it("reports an in-front point outside the picture as not visible, with an unclamped position", () => {
        // Vertical fov 90 degrees, aspect 2: at depth 10 the right edge is at x = 20.
        // x = 25 gives ndcX = 1.25, so CSS x = (1 + 1.25) * 400 = 900.
        const p = labelPosition(makeCamera(), makeCanvas(800, 400), { x: 25, y: 0, z: 10 });
        expect(p.visible).toBe(false);
        expect(p.x).toBeCloseTo(900);
        expect(p.y).toBeCloseTo(200);
    });

    it("scales backing-pixel positions into CSS pixels", () => {
        // Backing store is 2x the CSS size, so the centre is at CSS (400, 200).
        const p = labelPosition(makeCamera(), makeCanvas(1600, 800, 800, 400), { x: 0, y: 0, z: 10 });
        expect(p.visible).toBe(true);
        expect(p.x).toBeCloseTo(400);
        expect(p.y).toBeCloseTo(200);
    });

    it("returns not visible, without throwing, for a canvas with no size", () => {
        const p = labelPosition(makeCamera(), makeCanvas(0, 0, 0, 0), { x: 0, y: 0, z: 10 });
        expect(p.visible).toBe(false);
    });
});
