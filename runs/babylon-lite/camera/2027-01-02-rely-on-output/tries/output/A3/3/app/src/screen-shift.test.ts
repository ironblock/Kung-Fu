import { describe, expect, it } from "vitest";
import type { Camera } from "@babylonjs/lite";
import { trackScreenShift } from "./screen-shift.ts";

const W = 800;
const H = 600;
const ASPECT = W / H;

// Fake canvas: only the fields the tracker reads.
const canvas = { width: W, height: H, clientWidth: W, clientHeight: H } as unknown as HTMLCanvasElement;

// Plain-data camera at a position, looking down +z (identity orientation).
function makeCamera(x: number, y: number, z: number, fov: number) {
    const worldMatrix = new Float64Array(16);
    worldMatrix[0] = worldMatrix[5] = worldMatrix[10] = worldMatrix[15] = 1;
    worldMatrix[12] = x;
    worldMatrix[13] = y;
    worldMatrix[14] = z;
    return {
        fov,
        nearPlane: 0.1,
        farPlane: 1000,
        children: [],
        worldMatrix,
        worldMatrixVersion: 1,
    } as unknown as Camera & { worldMatrixVersion: number; fov: number };
}

function moveTo(cam: ReturnType<typeof makeCamera>, x: number, y: number, z: number) {
    cam.worldMatrix[12] = x;
    cam.worldMatrix[13] = y;
    cam.worldMatrix[14] = z;
    cam.worldMatrixVersion++;
}

// Horizontal NDC of a point at view-space (x, z) for a symmetric perspective with vertical fov.
const ndcX = (x: number, z: number, fov: number) => (x / z) * (1 / Math.tan(fov / 2)) / ASPECT;
const toPxX = (ndc: number) => (ndc + 1) * 0.5 * W;

describe("trackScreenShift", () => {
    it("reports zero when nothing changed", () => {
        const cam = makeCamera(0, 0, 0, 0.8);
        const t = trackScreenShift(cam, canvas);
        expect(t.shift({ x: 1, y: 0.5, z: 10 })).toEqual({ dx: 0, dy: 0 });
    });

    it("measures a sideways camera move", () => {
        const cam = makeCamera(0, 0, 0, 0.8);
        const t = trackScreenShift(cam, canvas);
        moveTo(cam, 0.5, 0, 0); // point at x=1 is now 0.5 to the right of the eye
        const before = toPxX(ndcX(1, 10, 0.8));
        const after = toPxX(ndcX(0.5, 10, 0.8));
        const s = t.shift({ x: 1, y: 0, z: 10 });
        expect(s.dx).toBeCloseTo(after - before, 6);
        expect(s.dy).toBeCloseTo(0, 6);
    });

    it("measures a field-of-view change with no camera move", () => {
        const cam = makeCamera(0, 0, 0, 0.8);
        const t = trackScreenShift(cam, canvas);
        cam.fov = 1.0;
        const before = toPxX(ndcX(1, 10, 0.8));
        const after = toPxX(ndcX(1, 10, 1.0));
        const s = t.shift({ x: 1, y: 0, z: 10 });
        expect(s.dx).toBeCloseTo(after - before, 6);
        expect(s.dy).toBeCloseTo(0, 6);
    });

    it("keeps a point on the optical axis fixed under zoom", () => {
        const cam = makeCamera(0, 0, 0, 0.8);
        const t = trackScreenShift(cam, canvas);
        cam.fov = 0.4;
        const s = t.shift({ x: 0, y: 0, z: 10 });
        expect(s.dx).toBeCloseTo(0, 6);
        expect(s.dy).toBeCloseTo(0, 6);
    });

    it("measures relative to the most recent mark", () => {
        const cam = makeCamera(0, 0, 0, 0.8);
        const t = trackScreenShift(cam, canvas);
        moveTo(cam, 0.5, 0, 0);
        t.mark();
        moveTo(cam, 0.75, 0, 0);
        const before = toPxX(ndcX(0.5, 10, 0.8)); // point x=1 relative to mark camera
        const after = toPxX(ndcX(0.25, 10, 0.8)); // relative to current camera
        const s = t.shift({ x: 1, y: 0, z: 10 });
        expect(s.dx).toBeCloseTo(after - before, 6);
    });

    it("combines a move and a fov change in one shift", () => {
        const cam = makeCamera(0, 0, 0, 0.8);
        const t = trackScreenShift(cam, canvas);
        moveTo(cam, 0.5, 0, 0);
        cam.fov = 1.2;
        const before = toPxX(ndcX(1, 10, 0.8));
        const after = toPxX(ndcX(0.5, 10, 1.2));
        expect(t.shift({ x: 1, y: 0, z: 10 }).dx).toBeCloseTo(after - before, 6);
    });

    it("handles floating-origin cameras (view translation zeroed by the library)", () => {
        const cam = makeCamera(100, 0, 0, 0.8) as unknown as Record<string, unknown>;
        cam._useFloatingOrigin = true;
        const t = trackScreenShift(cam as unknown as Camera, canvas);
        moveTo(cam as unknown as ReturnType<typeof makeCamera>, 100.5, 0, 0);
        const before = toPxX(ndcX(1, 10, 0.8));
        const after = toPxX(ndcX(0.5, 10, 0.8));
        const s = t.shift({ x: 101, y: 0, z: 10 });
        expect(s.dx).toBeCloseTo(after - before, 6);
    });
});
