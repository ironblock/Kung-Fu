import { describe, expect, it } from "vitest";
import type { Camera } from "@babylonjs/lite";
import { trackScreenShift } from "./screen-shift";

// Canvas 800x600 backing pixels, shown at the same CSS size unless a test says otherwise.
function makeCanvas(cssW = 800, cssH = 600) {
    return { width: 800, height: 600, clientWidth: cssW, clientHeight: cssH } as unknown as HTMLCanvasElement;
}

// Fake camera: plain data, world matrix column-major as in the library.
function makeCamera(fov = 0.8): Camera & { _useFloatingOrigin?: boolean } {
    const worldMatrix = new Float64Array(16);
    worldMatrix[0] = worldMatrix[5] = worldMatrix[10] = worldMatrix[15] = 1;
    // The library's matrix caches; real cameras always carry these buffers.
    return {
        fov, nearPlane: 0.1, farPlane: 1000, children: [], worldMatrix, worldMatrixVersion: 0,
        _viewCache: new Float64Array(16),
        _projCache: new Float64Array(16),
        _vpCache: new Float64Array(16),
    } as unknown as Camera;
}

/** Move the camera and bump its version the way the engine does. */
function setWorld(camera: Camera, f: (w: Float64Array) => void) {
    const c = camera as unknown as { worldMatrix: Float64Array; worldMatrixVersion: number };
    const w = new Float64Array(16);
    w[0] = w[5] = w[10] = w[15] = 1;
    f(w);
    c.worldMatrix = w;
    c.worldMatrixVersion++;
}

/** Focal length in pixels for a vertical field of view over H pixels. */
const focal = (fov: number, H: number) => H / 2 / Math.tan(fov / 2);

describe("trackScreenShift", () => {
    it("reports no shift when nothing moved", () => {
        const cam = makeCamera();
        const t = trackScreenShift(cam, makeCanvas());
        const r = t.shift({ x: 0.5, y: -0.25, z: 10 });
        expect(r.dx).toBeCloseTo(0, 9);
        expect(r.dy).toBeCloseTo(0, 9);
    });

    it("sees a sideways pan: a point moves opposite to the camera", () => {
        const cam = makeCamera(0.8);
        const t = trackScreenShift(cam, makeCanvas());
        setWorld(cam, (w) => { w[12] = 1; }); // camera moves +1 in x
        const r = t.shift({ x: 0, y: 0, z: 10 });
        expect(r.dx).toBeCloseTo(-focal(0.8, 600) / 10, 6);
        expect(r.dy).toBeCloseTo(0, 9);
    });

    it("measures from the last mark, not from creation", () => {
        const cam = makeCamera(0.8);
        const t = trackScreenShift(cam, makeCanvas());
        setWorld(cam, (w) => { w[12] = 1; });
        t.mark();
        setWorld(cam, (w) => { w[12] = 3; }); // further 2 units since mark
        const r = t.shift({ x: 0, y: 0, z: 10 });
        expect(r.dx).toBeCloseTo(-focal(0.8, 600) * 2 / 10, 6);
    });

    it("sees a change of field of view (zoom)", () => {
        const cam = makeCamera(0.8);
        const t = trackScreenShift(cam, makeCanvas());
        const p = { x: 1, y: 0, z: 10 };
        cam.fov = 0.4;
        const r = t.shift(p);
        // Point is 1 unit right at depth 10; its offset from centre is focal * 0.1.
        expect(r.dx).toBeCloseTo((focal(0.4, 600) - focal(0.8, 600)) * 0.1, 6);
    });

    it("sees a turn (yaw): the world moves opposite to the turn", () => {
        const cam = makeCamera(0.8);
        const t = trackScreenShift(cam, makeCanvas());
        const a = 0.05;
        // Columns are camera right, up, forward (left-handed, +X right, +Z forward).
        setWorld(cam, (w) => {
            w[0] = Math.cos(a); w[2] = -Math.sin(a);
            w[8] = Math.sin(a); w[10] = Math.cos(a);
        });
        const r = t.shift({ x: 0, y: 0, z: 10 });
        expect(r.dx).toBeCloseTo(-focal(0.8, 600) * Math.tan(a), 4);
        expect(r.dy).toBeCloseTo(0, 9);
    });

    it("reports in CSS pixels when the canvas is displayed at a different size", () => {
        const cam = makeCamera(0.8);
        const t = trackScreenShift(cam, makeCanvas(400, 300)); // half-size CSS
        setWorld(cam, (w) => { w[12] = 1; });
        const r = t.shift({ x: 0, y: 0, z: 10 });
        expect(r.dx).toBeCloseTo(-focal(0.8, 600) / 10 / 2, 6);
    });

    it("keeps working under floating origin with large coordinates", () => {
        const cam = makeCamera(0.8);
        cam._useFloatingOrigin = true;
        const big = 1e6;
        setWorld(cam, (w) => { w[12] = big; });
        const t = trackScreenShift(cam, makeCanvas());
        setWorld(cam, (w) => { w[12] = big + 1; });
        const r = t.shift({ x: big, y: 0, z: 10 });
        expect(r.dx).toBeCloseTo(-focal(0.8, 600) / 10, 3);
    });
});
