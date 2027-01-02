import { describe, expect, it } from "vitest";
import { createFreeCamera } from "@babylonjs/lite";
import type { Camera } from "@babylonjs/lite";
import { labelPosition } from "./label-position";

// Backing store 200x100 shown at 100x50 CSS pixels (device pixel ratio 2), so aspect = 2.
function makeCanvas(width = 200, height = 100, cssWidth = 100, cssHeight = 50): HTMLCanvasElement {
    return { width, height, clientWidth: cssWidth, clientHeight: cssHeight } as unknown as HTMLCanvasElement;
}

// Vertical fov 90 degrees: at distance d, the picture spans x = +-d*aspect and y = +-d.
function makeCamera(position: { x: number; y: number; z: number }, target: { x: number; y: number; z: number }): Camera {
    const cam = createFreeCamera(position, target);
    cam.fov = Math.PI / 2;
    cam.nearPlane = 0.1;
    cam.farPlane = 100;
    return cam;
}

const origin = { x: 0, y: 0, z: 0 };
const forward = { x: 0, y: 0, z: 1 };

describe("labelPosition", () => {
    it("puts the view centre at the middle of the canvas, in CSS pixels", () => {
        const r = labelPosition(makeCamera(origin, forward), makeCanvas(), { x: 0, y: 0, z: 10 });
        expect(r.x).toBeCloseTo(50, 6);
        expect(r.y).toBeCloseTo(25, 6);
        expect(r.visible).toBe(true);
    });

    it("reports edge positions as visible and just past the edges as not visible", () => {
        const cam = makeCamera(origin, forward);
        const canvas = makeCanvas();

        const inside = labelPosition(cam, canvas, { x: 19, y: 0, z: 10 });
        expect(inside.x).toBeCloseTo(97.5, 6);
        expect(inside.visible).toBe(true);

        const pastRight = labelPosition(cam, canvas, { x: 21, y: 0, z: 10 });
        expect(pastRight.x).toBeCloseTo(102.5, 6);
        expect(pastRight.visible).toBe(false);

        const pastTop = labelPosition(cam, canvas, { x: 0, y: 11, z: 10 });
        expect(pastTop.y).toBeCloseTo(-2.5, 6);
        expect(pastTop.visible).toBe(false);
    });

    it("is never visible behind the camera", () => {
        const r = labelPosition(makeCamera(origin, forward), makeCanvas(), { x: 0, y: 0, z: -10 });
        expect(r.visible).toBe(false);
    });

    it("treats points beyond the far plane as visible", () => {
        const r = labelPosition(makeCamera(origin, forward), makeCanvas(), { x: 0, y: 0, z: 1000 });
        expect(r.visible).toBe(true);
        expect(r.x).toBeCloseTo(50, 6);
        expect(r.y).toBeCloseTo(25, 6);
    });

    it("uses the camera position, not only the origin", () => {
        const cam = makeCamera({ x: 0, y: 0, z: -10 }, forward);
        const r = labelPosition(cam, makeCanvas(), origin);
        expect(r.x).toBeCloseTo(50, 6);
        expect(r.visible).toBe(true);
    });

    it("follows camera rotation", () => {
        // Looking down +X. At 10 units ahead the half-width is 10 * aspect = 20, so the right edge is at z = -20.
        const cam = makeCamera(origin, { x: 1, y: 0, z: 0 });
        const canvas = makeCanvas();
        expect(labelPosition(cam, canvas, { x: 10, y: 0, z: 0 }).visible).toBe(true);
        expect(labelPosition(cam, canvas, { x: 10, y: 0, z: -19 }).visible).toBe(true);
        expect(labelPosition(cam, canvas, { x: 10, y: 0, z: -21 }).visible).toBe(false);
        expect(labelPosition(cam, canvas, { x: -10, y: 0, z: 0 }).visible).toBe(false);
    });

    it("respects a sub-viewport and uses its rectangle for visibility", () => {
        const cam = makeCamera(origin, forward);
        cam.viewport = { x: 0.5, y: 0, width: 0.5, height: 1 };
        const canvas = makeCanvas();

        // Centre of the right half: effective aspect is 1, so the centre is at backing x = 150.
        const centre = labelPosition(cam, canvas, { x: 0, y: 0, z: 10 });
        expect(centre.x).toBeCloseTo(75, 6);
        expect(centre.y).toBeCloseTo(25, 6);
        expect(centre.visible).toBe(true);

        // Left edge of the right half is at CSS x = 50, so x = -10 is on the edge.
        expect(labelPosition(cam, canvas, { x: -10, y: 0, z: 10 }).visible).toBe(true);
        expect(labelPosition(cam, canvas, { x: -11, y: 0, z: 10 }).visible).toBe(false);
    });

    it("handles floating-origin cameras, where the view has no translation", () => {
        const cam = makeCamera({ x: 1000, y: 0, z: -10 }, { x: 1000, y: 0, z: 0 }) as Camera & { _useFloatingOrigin?: boolean };
        cam._useFloatingOrigin = true;
        const r = labelPosition(cam, makeCanvas(), { x: 1000, y: 0, z: 0 });
        expect(r.x).toBeCloseTo(50, 6);
        expect(r.y).toBeCloseTo(25, 6);
        expect(r.visible).toBe(true);
    });

    it("returns hidden results for non-finite points and zero-sized canvases", () => {
        const cam = makeCamera(origin, forward);
        expect(labelPosition(cam, makeCanvas(), { x: NaN, y: 0, z: 10 }).visible).toBe(false);
        const empty = labelPosition(cam, makeCanvas(0, 0, 0, 0), { x: 0, y: 0, z: 10 });
        expect(empty.visible).toBe(false);
    });
});
