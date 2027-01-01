import { describe, expect, it } from "vitest";
import {
    createArcRotateCamera,
    createFreeCamera,
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreen,
} from "@babylonjs/lite";
import type { Camera } from "@babylonjs/lite";
import { trackScreenShift } from "./screen-shift";

const W = 800;
const H = 400;
const aspect = W / H;

function fakeCanvas(): HTMLCanvasElement {
    return { width: W, height: H, clientWidth: W, clientHeight: H } as unknown as HTMLCanvasElement;
}

function expectClose(actual: number, expected: number) {
    expect(Math.abs(actual - expected)).toBeLessThan(1e-9);
}

/** Screen position by the library's own projection helper, for cross-checking. */
function libScreen(camera: Camera, p: { x: number; y: number; z: number }) {
    // Used immediately, before any other library call could overwrite the cache buffers.
    const view = getViewMatrix(camera);
    const vp = getViewProjectionMatrix(camera, aspect);
    const r = projectWorldToScreen(p, view, vp, {
        viewport: { x: 0, y: 0, width: W, height: H },
        backingWidth: W,
        backingHeight: H,
        cssWidth: W,
        cssHeight: H,
    });
    return { x: r.cssX, y: r.cssY };
}

describe("trackScreenShift", () => {
    it("pan right moves the point left by the analytic amount", () => {
        const cam = createFreeCamera({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
        const canvas = fakeCanvas();
        const tracker = trackScreenShift(cam, canvas);
        cam.position.x = 1;
        cam.target.x = 1;
        // view-space x of the point is -1, depth 10
        const tan = 1 / Math.tan(0.8 * 0.5);
        const ndc = (-1 * tan) / aspect / 10;
        const s = tracker.shift({ x: 0, y: 0, z: 10 });
        expectClose(s.dx, (ndc * W) / 2);
        expectClose(s.dy, 0);
    });

    it("moving the camera up moves the point down (dy positive)", () => {
        const cam = createFreeCamera({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
        const tracker = trackScreenShift(cam, fakeCanvas());
        cam.position.y = 1;
        cam.target.y = 1;
        const tan = 1 / Math.tan(0.8 * 0.5);
        const ndcY = (-1 * tan) / 10;
        const s = tracker.shift({ x: 0, y: 0, z: 10 });
        expectClose(s.dx, 0);
        expectClose(s.dy, (-ndcY * H) / 2);
        expect(s.dy).toBeGreaterThan(0);
    });

    it("zooming by fov moves an off-centre point outward", () => {
        const cam = createFreeCamera({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
        const tracker = trackScreenShift(cam, fakeCanvas());
        const ndcAt = (fov: number) => (1 / Math.tan(fov / 2)) / aspect * 1 / 10;
        cam.fov = 0.4;
        const s = tracker.shift({ x: 1, y: 0, z: 10 });
        expectClose(s.dx, ((ndcAt(0.4) - ndcAt(0.8)) * W) / 2);
        expect(s.dx).toBeGreaterThan(0);
    });

    it("measures from the last mark, and the mark keeps its own copy", () => {
        const cam = createFreeCamera({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
        const tracker = trackScreenShift(cam, fakeCanvas());
        const p = { x: 0.5, y: 0.25, z: 8 };
        cam.position.x = 2;
        cam.target.x = 2;
        tracker.mark();
        const before = tracker.shift(p);
        expectClose(before.dx, 0);
        expectClose(before.dy, 0);
        cam.position.x = 3;
        cam.target.x = 3;
        const after = tracker.shift(p);
        expect(Math.abs(after.dx)).toBeGreaterThan(1);
        // moving back to the marked pose brings the shift back to zero
        cam.position.x = 2;
        cam.target.x = 2;
        const back = tracker.shift(p);
        expectClose(back.dx, 0);
        expectClose(back.dy, 0);
    });

    it("matches the difference of the library's projected screen positions (ArcRotate, mixed changes)", () => {
        const cam = createArcRotateCamera(0.3, 1.1, 12, { x: 0, y: 0, z: 0 });
        const canvas = fakeCanvas();
        const tracker = trackScreenShift(cam, canvas);
        const points = [
            { x: 1, y: 0.5, z: 0.25 },
            { x: -2, y: 1, z: 1.5 },
            { x: 0.2, y: -1.2, z: -0.7 },
        ];
        const marks = points.map((p) => libScreen(cam, p));
        tracker.mark();
        const markScreens = points.map((p) => libScreen(cam, p));
        expect(markScreens).toEqual(marks);

        const steps: Array<() => void> = [
            () => (cam.alpha = 0.9),
            () => (cam.beta = 0.6),
            () => (cam.radius = 7),
            () => (cam.fov = 0.55),
            () => {
                cam.target.x = 0.4;
                cam.target.y = -0.2;
            },
        ];
        for (const step of steps) {
            step();
            points.forEach((p, i) => {
                const after = libScreen(cam, p);
                const s = tracker.shift(p);
                expectClose(s.dx, after.x - markScreens[i].x);
                expectClose(s.dy, after.y - markScreens[i].y);
            });
        }
    });

    it("gives the same result under floating origin as without it", () => {
        const make = (fo: boolean) => {
            const cam = createFreeCamera({ x: 5, y: 2, z: -3 }, { x: 5, y: 2, z: 7 });
            (cam as Camera & { _useFloatingOrigin?: boolean })._useFloatingOrigin = fo;
            return cam;
        };
        const a = make(false);
        const b = make(true);
        const ta = trackScreenShift(a, fakeCanvas());
        const tb = trackScreenShift(b, fakeCanvas());
        const p = { x: 6, y: 1, z: 4 };
        for (const c of [a, b]) {
            c.position.x = 4;
            c.target.x = 4;
            c.position.y = 3;
            c.target.y = 3;
            c.fov = 0.6;
        }
        const sa = ta.shift(p);
        const sb = tb.shift(p);
        expectClose(sa.dx, sb.dx);
        expectClose(sa.dy, sb.dy);
    });
});
