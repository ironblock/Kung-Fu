import { describe, expect, it } from "vitest";
import { createFreeCamera } from "@babylonjs/lite";
import { trackScreenShift } from "./screen-shift";

type V = { x: number; y: number; z: number };

const sub = (a: V, b: V): V => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const dot = (a: V, b: V): number => a.x * b.x + a.y * b.y + a.z * b.z;
const cross = (a: V, b: V): V => ({
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
});
const norm = (a: V): V => {
    const l = Math.hypot(a.x, a.y, a.z);
    return { x: a.x / l, y: a.y / l, z: a.z / l };
};

/**
 * Independent reference: left-handed, Y up, perspective, WebGPU-style CSS mapping.
 * Does not use any library matrix code.
 */
function reference(
    p: V,
    pos: V,
    target: V,
    fov: number,
    canvasW: number,
    canvasH: number,
    cssW: number,
    cssH: number,
): { x: number; y: number } {
    const f = norm(sub(target, pos));
    const r = norm(cross({ x: 0, y: 1, z: 0 }, f));
    const u = cross(f, r);
    const d = sub(p, pos);
    const xv = dot(d, r);
    const yv = dot(d, u);
    const zv = dot(d, f);
    const t = 1 / Math.tan(fov / 2);
    const aspect = canvasW / canvasH;
    const ndcX = ((t / aspect) * xv) / zv;
    const ndcY = (t * yv) / zv;
    return { x: ((ndcX + 1) / 2) * cssW, y: ((1 - ndcY) / 2) * cssH };
}

type FakeCanvas = { width: number; height: number; clientWidth: number; clientHeight: number };

function fakeCanvas(w: number, h: number, cssW: number, cssH: number): FakeCanvas {
    return { width: w, height: h, clientWidth: cssW, clientHeight: cssH };
}

const asCanvas = (c: FakeCanvas): HTMLCanvasElement => c as unknown as HTMLCanvasElement;

const P: V = { x: 0.5, y: 0.5, z: 0 };

describe("trackScreenShift", () => {
    it("reports zero when nothing changed", () => {
        const cam = createFreeCamera({ x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 });
        cam.fov = 1;
        const canvas = fakeCanvas(800, 600, 400, 300);
        const tracker = trackScreenShift(cam, asCanvas(canvas));
        const s = tracker.shift(P);
        expect(s.dx).toBeCloseTo(0, 6);
        expect(s.dy).toBeCloseTo(0, 6);
    });

    it("tracks a sideways pan", () => {
        const cam = createFreeCamera({ x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 });
        cam.fov = 1;
        const canvas = fakeCanvas(800, 600, 400, 300);
        const tracker = trackScreenShift(cam, asCanvas(canvas));

        cam.position.x = 1;
        cam.target.x = 1;
        const before = reference(P, { x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 }, 1, 800, 600, 400, 300);
        const after = reference(P, { x: 1, y: 0, z: -10 }, { x: 1, y: 0, z: 0 }, 1, 800, 600, 400, 300);
        const s = tracker.shift(P);
        expect(s.dx).toBeCloseTo(after.x - before.x, 3);
        expect(s.dy).toBeCloseTo(after.y - before.y, 3);
        expect(s.dx).toBeLessThan(0);
    });

    it("tracks a field-of-view change as a zoom", () => {
        const cam = createFreeCamera({ x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 });
        cam.fov = 1;
        const canvas = fakeCanvas(800, 600, 400, 300);
        const tracker = trackScreenShift(cam, asCanvas(canvas));

        cam.fov = 0.5;
        const before = reference(P, { x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 }, 1, 800, 600, 400, 300);
        const after = reference(P, { x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 }, 0.5, 800, 600, 400, 300);
        const s = tracker.shift(P);
        expect(s.dx).toBeCloseTo(after.x - before.x, 3);
        expect(s.dy).toBeCloseTo(after.y - before.y, 3);
    });

    it("tracks a turn of the camera", () => {
        const cam = createFreeCamera({ x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 });
        cam.fov = 1;
        const canvas = fakeCanvas(800, 600, 400, 300);
        const tracker = trackScreenShift(cam, asCanvas(canvas));

        cam.target.x = 5;
        cam.target.z = 0;
        const before = reference(P, { x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 }, 1, 800, 600, 400, 300);
        const after = reference(P, { x: 0, y: 0, z: -10 }, { x: 5, y: 0, z: 0 }, 1, 800, 600, 400, 300);
        const s = tracker.shift(P);
        expect(s.dx).toBeCloseTo(after.x - before.x, 3);
        expect(s.dy).toBeCloseTo(after.y - before.y, 3);
    });

    it("measures from the last mark, not from creation", () => {
        const cam = createFreeCamera({ x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 });
        cam.fov = 1;
        const canvas = fakeCanvas(800, 600, 400, 300);
        const tracker = trackScreenShift(cam, asCanvas(canvas));

        cam.position.x = 1;
        cam.target.x = 1;
        tracker.mark();
        cam.fov = 0.5;
        const before = reference(P, { x: 1, y: 0, z: -10 }, { x: 1, y: 0, z: 0 }, 1, 800, 600, 400, 300);
        const after = reference(P, { x: 1, y: 0, z: -10 }, { x: 1, y: 0, z: 0 }, 0.5, 800, 600, 400, 300);
        const s = tracker.shift(P);
        expect(s.dx).toBeCloseTo(after.x - before.x, 3);
        expect(s.dy).toBeCloseTo(after.y - before.y, 3);
    });

    it("works with floating origin on and far-from-origin coordinates", () => {
        const off = 1000;
        const cam = createFreeCamera({ x: off, y: 0, z: off - 10 }, { x: off, y: 0, z: off });
        cam.fov = 1;
        (cam as unknown as { _useFloatingOrigin: boolean })._useFloatingOrigin = true;
        const canvas = fakeCanvas(800, 600, 400, 300);
        const tracker = trackScreenShift(cam, asCanvas(canvas));

        cam.position.x = off + 1;
        cam.target.x = off + 1;
        const pWorld = { x: off + P.x, y: P.y, z: off + P.z };
        const before = reference(pWorld, { x: off, y: 0, z: off - 10 }, { x: off, y: 0, z: off }, 1, 800, 600, 400, 300);
        const after = reference(pWorld, { x: off + 1, y: 0, z: off - 10 }, { x: off + 1, y: 0, z: off }, 1, 800, 600, 400, 300);
        const s = tracker.shift(pWorld);
        expect(s.dx).toBeCloseTo(after.x - before.x, 2);
        expect(s.dy).toBeCloseTo(after.y - before.y, 2);
    });

    it("does not treat a canvas resize as camera motion", () => {
        const cam = createFreeCamera({ x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 });
        cam.fov = 1;
        const canvas = fakeCanvas(800, 600, 400, 300);
        const tracker = trackScreenShift(cam, asCanvas(canvas));

        canvas.width = 1600;
        canvas.height = 600;
        canvas.clientWidth = 800;
        canvas.clientHeight = 300;
        const s = tracker.shift(P);
        expect(s.dx).toBeCloseTo(0, 6);
        expect(s.dy).toBeCloseTo(0, 6);
    });
});
