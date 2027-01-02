import { describe, expect, it } from "vitest";
import { createFreeCamera, type Camera } from "@babylonjs/lite";
import { labelPosition } from "./label-position";

const FOV = 0.8;
const W = 800;
const H = 600;
const ASPECT = W / H;
const T = Math.tan(FOV / 2);

/** Real library camera at `pos`, looking down +Z, with a far plane of 1000. */
function makeCamera(pos = { x: 0, y: 0, z: 0 }): Camera {
    const camera = createFreeCamera(pos, { x: pos.x, y: pos.y, z: pos.z + 1 });
    camera.fov = FOV;
    camera.nearPlane = 0.1;
    camera.farPlane = 1000;
    return camera;
}

function makeCanvas(width = W, height = H, cssWidth = width, cssHeight = height): HTMLCanvasElement {
    return { width, height, clientWidth: cssWidth, clientHeight: cssHeight } as unknown as HTMLCanvasElement;
}

describe("labelPosition", () => {
    it("puts a point straight ahead at the canvas centre, visible", () => {
        const p = labelPosition(makeCamera(), makeCanvas(), { x: 0, y: 0, z: 10 });
        expect(p.x).toBeCloseTo(W / 2, 6);
        expect(p.y).toBeCloseTo(H / 2, 6);
        expect(p.visible).toBe(true);
    });

    it("treats points beyond the far clipping distance as visible", () => {
        const p = labelPosition(makeCamera(), makeCanvas(), { x: 0, y: 0, z: 5000 });
        expect(p.x).toBeCloseTo(W / 2, 6);
        expect(p.y).toBeCloseTo(H / 2, 6);
        expect(p.visible).toBe(true);
    });

    it("never marks a point behind the camera visible", () => {
        expect(labelPosition(makeCamera(), makeCanvas(), { x: 0, y: 0, z: -10 }).visible).toBe(false);
        expect(labelPosition(makeCamera(), makeCanvas(), { x: 0, y: 0, z: 0 }).visible).toBe(false);
    });

    it("keeps an in-front point just inside the right edge visible", () => {
        const z = 10;
        const p = labelPosition(makeCamera(), makeCanvas(), { x: 0.9 * z * T * ASPECT, y: 0, z });
        expect(p.visible).toBe(true);
        expect(p.x).toBeCloseTo(W / 2 + 0.9 * (W / 2), 4);
    });

    it("reports in-front points past the right edge as not visible, with x past the edge", () => {
        const z = 10;
        const p = labelPosition(makeCamera(), makeCanvas(), { x: 1.2 * z * T * ASPECT, y: 0, z });
        expect(p.visible).toBe(false);
        expect(p.x).toBeGreaterThan(W);
        expect(p.x).toBeCloseTo(W / 2 + 1.2 * (W / 2), 4);
    });

    it("reports in-front points past the left edge as not visible, with x below zero", () => {
        const z = 10;
        const p = labelPosition(makeCamera(), makeCanvas(), { x: -1.2 * z * T * ASPECT, y: 0, z });
        expect(p.visible).toBe(false);
        expect(p.x).toBeLessThan(0);
    });

    it("reports in-front points above the top edge as not visible, with y below zero", () => {
        const z = 10;
        const p = labelPosition(makeCamera(), makeCanvas(), { x: 0, y: 1.2 * z * T, z });
        expect(p.visible).toBe(false);
        expect(p.y).toBeLessThan(0);
    });

    it("accounts for the camera position", () => {
        const p = labelPosition(makeCamera({ x: 100, y: 0, z: 0 }), makeCanvas(), { x: 100, y: 0, z: 10 });
        // The library stores matrices as float32, so allow a sub-0.01px rounding error here.
        expect(p.x).toBeCloseTo(W / 2, 2);
        expect(p.visible).toBe(true);
    });

    it("returns CSS pixels when the backing store differs from the layout size", () => {
        const p = labelPosition(makeCamera(), makeCanvas(1600, 1200, 800, 600), { x: 0, y: 0, z: 10 });
        expect(p.x).toBeCloseTo(400, 6);
        expect(p.y).toBeCloseTo(300, 6);
        expect(p.visible).toBe(true);
    });

    it("uses the floating-origin rebase when the camera is flagged for it", () => {
        const origin = 1e6;
        const camera = makeCamera({ x: origin, y: 0, z: 0 });
        (camera as { _useFloatingOrigin?: boolean })._useFloatingOrigin = true;
        const p = labelPosition(camera, makeCanvas(), { x: origin, y: 0, z: 10 });
        expect(p.x).toBeCloseTo(W / 2, 3);
        expect(p.y).toBeCloseTo(H / 2, 3);
        expect(p.visible).toBe(true);
    });
});
