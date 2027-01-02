import { describe, expect, it } from "vitest";
import { createFreeCamera } from "@babylonjs/lite";
import { labelPosition } from "./label-position";

function makeCanvas(w: number, h: number, cssW: number, cssH: number): HTMLCanvasElement {
    return { width: w, height: h, clientWidth: cssW, clientHeight: cssH } as unknown as HTMLCanvasElement;
}

describe("labelPosition (temporary check)", () => {
    it("centre point in front is visible at canvas centre", () => {
        const cam = createFreeCamera([0, 0, 0], [0, 0, 1]);
        const r = labelPosition(cam, makeCanvas(800, 600, 800, 600), { x: 0, y: 0, z: 10 });
        console.log("centre", r, cam.worldMatrix[14], cam.farPlane);
        expect(r.visible).toBe(true);
        expect(r.x).toBeCloseTo(400, 3);
        expect(r.y).toBeCloseTo(300, 3);
    });

    it("point behind camera is never visible", () => {
        const cam = createFreeCamera([0, 0, 0], [0, 0, 1]);
        const r = labelPosition(cam, makeCanvas(800, 600, 800, 600), { x: 0, y: 0, z: -10 });
        console.log("behind", r);
        expect(r.visible).toBe(false);
    });

    it("in front but off the side: not visible, x past the edge", () => {
        const cam = createFreeCamera([0, 0, 0], [0, 0, 1]);
        const r = labelPosition(cam, makeCanvas(800, 600, 800, 600), { x: 1000, y: 0, z: 10 });
        console.log("side", r);
        expect(r.visible).toBe(false);
        expect(r.x).toBeGreaterThan(800);
    });

    it("beyond far plane still visible", () => {
        const cam = createFreeCamera([0, 0, 0], [0, 0, 1]);
        const r = labelPosition(cam, makeCanvas(800, 600, 800, 600), { x: 0, y: 0, z: 1e6 });
        console.log("far", r, cam.farPlane);
        expect(r.visible).toBe(true);
    });

    it("css size differing from backing size scales coordinates", () => {
        const cam = createFreeCamera([0, 0, 0], [0, 0, 1]);
        const r = labelPosition(cam, makeCanvas(1600, 1200, 800, 600), { x: 0, y: 0, z: 10 });
        console.log("hidpi", r);
        expect(r.visible).toBe(true);
        expect(r.x).toBeCloseTo(400, 3);
        expect(r.y).toBeCloseTo(300, 3);
    });

    it("floating-origin camera: matrices relative to camera position", () => {
        const cam = createFreeCamera([100000, 0, 0], [100000, 0, 1]);
        (cam as any)._useFloatingOrigin = true;
        const r = labelPosition(cam, makeCanvas(800, 600, 800, 600), { x: 100000, y: 0, z: 10 });
        console.log("lwr", r);
        expect(r.visible).toBe(true);
        expect(r.x).toBeCloseTo(400, 3);
    });

    it("canvas with no css size falls back to backing pixels", () => {
        const cam = createFreeCamera([0, 0, 0], [0, 0, 1]);
        const r = labelPosition(cam, makeCanvas(800, 600, 0, 0), { x: 0, y: 0, z: 10 });
        console.log("nocss", r);
        expect(r.visible).toBe(true);
    });
});
