import { describe, expect, it } from "vitest";
import {
    createFreeCamera,
    enableOrthographicCamera,
    getCameraPosition,
    getEffectiveAspectRatio,
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreen,
} from "@babylonjs/lite";
import type { Camera } from "@babylonjs/lite";
import { trackScreenShift } from "./screen-shift";

const BACK_W = 800;
const BACK_H = 600;
const CSS_W = 400;
const CSS_H = 300;

function makeCanvas(): HTMLCanvasElement {
    return { width: BACK_W, height: BACK_H, clientWidth: CSS_W, clientHeight: CSS_H } as unknown as HTMLCanvasElement;
}

/** Oracle: the library's own projection, read fresh (copied) at the current camera state. */
function oracle(camera: Camera, p: { x: number; y: number; z: number }) {
    const aspect = getEffectiveAspectRatio(camera, BACK_W, BACK_H);
    // Used immediately, and the results below are plain numbers, so the cache objects need no copy here.
    const view = getViewMatrix(camera);
    const vp = getViewProjectionMatrix(camera, aspect);
    const fo = (camera as unknown as { _useFloatingOrigin?: boolean })._useFloatingOrigin;
    const r = projectWorldToScreen(p, view, vp, {
        viewport: { x: 0, y: 0, width: BACK_W, height: BACK_H },
        backingWidth: BACK_W,
        backingHeight: BACK_H,
        cssWidth: CSS_W,
        cssHeight: CSS_H,
        worldOrigin: fo ? getCameraPosition(camera) : undefined,
    });
    return { x: r.cssX, y: r.cssY, behind: r.behindCamera };
}

function mulberry32(seed: number) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

describe("trackScreenShift", () => {
    it("reports zero shift for an unchanged camera", () => {
        const cam = createFreeCamera({ x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 });
        const t = trackScreenShift(cam, makeCanvas());
        const s = t.shift({ x: 1.5, y: -0.7, z: 0.3 });
        expect(s.dx).toBeCloseTo(0, 9);
        expect(s.dy).toBeCloseTo(0, 9);
    });

    it("matches a hand-computed sideways pan", () => {
        const cam = createFreeCamera({ x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 });
        const canvas = makeCanvas();
        const t = trackScreenShift(cam, canvas);
        // Move the camera 0.5 to the right, keeping its orientation.
        cam.position.x = 0.5;
        cam.target.x = 0.5;
        const p = { x: 0, y: 0, z: 0 };
        // Eye-space x is -0.5, depth is 10. ndcX = x * cot(fov/2) / (aspect * depth).
        const cot = 1 / Math.tan(0.8 * 0.5);
        const aspect = BACK_W / BACK_H;
        const expectedDx = ((-0.5 * cot) / (aspect * 10)) * (CSS_W / 2);
        const s = t.shift(p);
        expect(s.dx).toBeCloseTo(expectedDx, 6);
        expect(s.dy).toBeCloseTo(0, 9);
    });

    it("measures from the last mark, not from creation", () => {
        const cam = createFreeCamera({ x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 });
        const t = trackScreenShift(cam, makeCanvas());
        cam.position.x = 1;
        cam.target.x = 1;
        t.mark();
        const s = t.shift({ x: 0, y: 0, z: 0 });
        expect(s.dx).toBeCloseTo(0, 9);
        expect(s.dy).toBeCloseTo(0, 9);
    });

    it("moves off-centre points outward when the fov narrows", () => {
        const cam = createFreeCamera({ x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 });
        const canvas = makeCanvas();
        const t = trackScreenShift(cam, canvas);
        cam.fov = 0.4;
        const s = t.shift({ x: 2, y: 0, z: 0 });
        expect(s.dx).toBeGreaterThan(0);
        expect(s.dy).toBeCloseTo(0, 9);
        // The point on the target stays put.
        expect(t.shift({ x: 0, y: 0, z: 0 }).dx).toBeCloseTo(0, 9);
    });

    it("agrees with the library projection across random moves, turns, zooms and marks", () => {
        for (const fo of [false, true]) {
            const rnd = mulberry32(fo ? 7 : 12345);
            const range = (lo: number, hi: number) => lo + (hi - lo) * rnd();
            const cam = createFreeCamera({ x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 });
            if (fo) (cam as unknown as { _useFloatingOrigin: boolean })._useFloatingOrigin = true;
            const canvas = makeCanvas();
            const t = trackScreenShift(cam, canvas);

            let base = [
                { p: { x: 0.4, y: -0.3, z: 0.2 }, o: oracle(cam, { x: 0.4, y: -0.3, z: 0.2 }) },
                { p: { x: -1, y: 0.8, z: -0.5 }, o: oracle(cam, { x: -1, y: 0.8, z: -0.5 }) },
            ];
            let checked = 0;

            for (let step = 0; step < 300; step++) {
                const op = rnd();
                if (op < 0.3) {
                    const dx = range(-0.3, 0.3), dy = range(-0.3, 0.3), dz = range(-0.3, 0.3);
                    cam.position.x += dx; cam.position.y += dy; cam.position.z += dz;
                    cam.target.x += dx; cam.target.y += dy; cam.target.z += dz;
                } else if (op < 0.5) {
                    cam.target.x = range(-1.5, 1.5);
                    cam.target.y = range(-1.5, 1.5);
                    cam.target.z = range(-1.5, 1.5);
                } else if (op < 0.65) {
                    cam.fov = range(0.3, 1.2);
                } else if (op < 0.75) {
                    // Mark and re-baseline both the tracker and the oracle.
                    t.mark();
                    base = [
                        { p: { x: 0.4, y: -0.3, z: 0.2 }, o: oracle(cam, { x: 0.4, y: -0.3, z: 0.2 }) },
                        { p: { x: -1, y: 0.8, z: -0.5 }, o: oracle(cam, { x: -1, y: 0.8, z: -0.5 }) },
                    ];
                    continue;
                }
                // Otherwise: just check the shift.
                for (const b of base) {
                    const now = oracle(cam, b.p);
                    if (b.o.behind || now.behind) continue;
                    const s = t.shift(b.p);
                    const expDx = now.x - b.o.x;
                    const expDy = now.y - b.o.y;
                    expect(Math.abs(s.dx - expDx)).toBeLessThan(1e-6 * (1 + Math.abs(expDx)));
                    expect(Math.abs(s.dy - expDy)).toBeLessThan(1e-6 * (1 + Math.abs(expDy)));
                    checked++;
                }
            }
            expect(checked).toBeGreaterThan(100);
        }
    });

    it("matches the library projection for an orthographic camera", () => {
        const cam = createFreeCamera({ x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 });
        enableOrthographicCamera(cam, { halfHeight: 2 });
        const canvas = makeCanvas();
        const t = trackScreenShift(cam, canvas);
        const p = { x: 1, y: 0.5, z: 0 };
        const before = oracle(cam, p);
        cam.ortho!.halfHeight = 1;
        const after = oracle(cam, p);
        const s = t.shift(p);
        expect(Number.isFinite(s.dx)).toBe(true);
        expect(s.dx).toBeCloseTo(after.x - before.x, 6);
        expect(s.dy).toBeCloseTo(after.y - before.y, 6);
    });
});
