import { describe, expect, it } from "vitest";
import { createArcRotateCamera, createFreeCamera, enableOrthographicCamera, getViewProjectionMatrix } from "@babylonjs/lite";
import type { Camera } from "@babylonjs/lite";
import { trackScreenShift } from "./screen-shift.ts";

type Vec = { x: number; y: number; z: number };

// A canvas whose backing store is 2x its CSS size (devicePixelRatio 2).
function fakeCanvas(cssW = 400, cssH = 300, dpr = 2): HTMLCanvasElement {
    return { width: cssW * dpr, height: cssH * dpr, clientWidth: cssW, clientHeight: cssH } as unknown as HTMLCanvasElement;
}

/** Independent reference: project with a hand-built left-handed look-at + perspective, in CSS px. */
function refProject(eye: Vec, target: Vec, fov: number, p: Vec, cssW: number, cssH: number) {
    const sub = (a: Vec, b: Vec) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
    const dot = (a: Vec, b: Vec) => a.x * b.x + a.y * b.y + a.z * b.z;
    const cross = (a: Vec, b: Vec) => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
    const norm = (a: Vec) => {
        const l = Math.hypot(a.x, a.y, a.z);
        return { x: a.x / l, y: a.y / l, z: a.z / l };
    };
    const f = norm(sub(target, eye));
    const r = norm(cross({ x: 0, y: 1, z: 0 }, f));
    const u = cross(f, r);
    const d = sub(p, eye);
    const vx = dot(d, r), vy = dot(d, u), vz = dot(d, f);
    const t = 1 / Math.tan(fov / 2);
    const aspect = cssW / cssH;
    const ndcX = (vx * t) / aspect / vz;
    const ndcY = (vy * t) / vz;
    return { x: ((ndcX + 1) / 2) * cssW, y: ((1 - ndcY) / 2) * cssH };
}

const points: Vec[] = [
    { x: 0, y: 0, z: 0 },
    { x: 1, y: 0.5, z: -0.3 },
    { x: -2, y: 1, z: 1 },
];

describe("trackScreenShift", () => {
    it("is zero when nothing changed", () => {
        const cam = createFreeCamera({ x: 0, y: 1, z: -10 }, { x: 0, y: 0, z: 0 });
        const t = trackScreenShift(cam, fakeCanvas());
        for (const p of points) {
            const s = t.shift(p);
            expect(s.dx).toBeCloseTo(0, 6);
            expect(s.dy).toBeCloseTo(0, 6);
        }
    });

    it("matches a reference projection after move + turn + fov change", () => {
        const eye0 = { x: 0, y: 1, z: -10 }, tgt0 = { x: 0, y: 0, z: 0 }, fov0 = 0.8;
        const eye1 = { x: 3, y: 2, z: -8 }, tgt1 = { x: 0.5, y: 0.2, z: 0 }, fov1 = 0.5;
        const cam = createFreeCamera(eye0, tgt0);
        cam.fov = fov0;
        const canvas = fakeCanvas();
        const t = trackScreenShift(cam, canvas);
        // Something else (the renderer) reads the camera's matrices each frame.
        getViewProjectionMatrix(cam, canvas.width / canvas.height);

        cam.position.set(eye1.x, eye1.y, eye1.z);
        cam.target.set(tgt1.x, tgt1.y, tgt1.z);
        cam.fov = fov1;
        getViewProjectionMatrix(cam, canvas.width / canvas.height);

        for (const p of points) {
            const a = refProject(eye0, tgt0, fov0, p, 400, 300);
            const b = refProject(eye1, tgt1, fov1, p, 400, 300);
            const s = t.shift(p);
            expect(s.dx).toBeCloseTo(b.x - a.x, 2);
            expect(s.dy).toBeCloseTo(b.y - a.y, 2);
        }
    });

    it("sees an fov-only zoom, and mark() resets the baseline", () => {
        const cam = createFreeCamera({ x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 });
        const t = trackScreenShift(cam, fakeCanvas());
        const p = { x: 1, y: 1, z: 0 };
        cam.fov = cam.fov / 2; // zoom in: point moves right and up
        const s = t.shift(p);
        expect(s.dx).toBeGreaterThan(1);
        expect(s.dy).toBeLessThan(-1);
        t.mark();
        const z = t.shift(p);
        expect(z.dx).toBeCloseTo(0, 6);
        expect(z.dy).toBeCloseTo(0, 6);
    });

    it("works for an arc-rotate camera that orbits", () => {
        const cam: Camera = createArcRotateCamera(-Math.PI / 2, Math.PI / 2, 10, { x: 0, y: 0, z: 0 });
        const t = trackScreenShift(cam, fakeCanvas());
        const p = { x: 0, y: 0, z: 0 };
        (cam as ReturnType<typeof createArcRotateCamera>).alpha += 0.3;
        // The orbit target stays centred.
        const s = t.shift(p);
        expect(s.dx).toBeCloseTo(0, 4);
        expect(s.dy).toBeCloseTo(0, 4);
        const eyeAt = (a: number) => ({ x: 10 * Math.cos(a), y: 0, z: 10 * Math.sin(a) });
        const o = { x: 0, y: 0, z: 0 };
        for (const q of [{ x: 0, y: 0.5, z: 3 }, { x: -2, y: -1, z: -2 }]) {
            const a = refProject(eyeAt(-Math.PI / 2), o, 0.8, q, 400, 300);
            const b = refProject(eyeAt(-Math.PI / 2 + 0.3), o, 0.8, q, 400, 300);
            const r = t.shift(q);
            expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeGreaterThan(5);
            expect(r.dx).toBeCloseTo(b.x - a.x, 2);
            expect(r.dy).toBeCloseTo(b.y - a.y, 2);
        }
    });

    it("handles orthographic zoom", () => {
        const cam = createFreeCamera({ x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 });
        const ortho = enableOrthographicCamera(cam, { halfHeight: 5 });
        const t = trackScreenShift(cam, fakeCanvas());
        ortho.halfHeight = 2.5;
        // y=1 is 30px above centre at halfHeight 5 (150px per 5 units) and 60px at 2.5.
        const s = t.shift({ x: 0, y: 1, z: 0 });
        expect(s.dx).toBeCloseTo(0, 4);
        expect(s.dy).toBeCloseTo(-30, 3);
    });
});
