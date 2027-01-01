import { describe, expect, it } from "vitest";
import {
    createFreeCamera,
    getEffectiveAspectRatio,
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreen,
    resolveCameraViewport,
} from "@babylonjs/lite";
import type { Camera, FreeCamera, Mat4 } from "@babylonjs/lite";
import { trackScreenShift } from "./screen-shift";

type FakeCanvas = { width: number; height: number; clientWidth: number; clientHeight: number };

function makeCanvas(width: number, height: number, cssWidth: number, cssHeight: number): HTMLCanvasElement {
    const c: FakeCanvas = { width, height, clientWidth: cssWidth, clientHeight: cssHeight };
    return c as unknown as HTMLCanvasElement;
}

/** Ground truth from the engine's own cached view and view-projection matrices. */
function engineCss(camera: Camera, canvas: HTMLCanvasElement, p: { x: number; y: number; z: number }) {
    const aspect = getEffectiveAspectRatio(camera, canvas.width, canvas.height);
    const r = projectWorldToScreen(
        p,
        getViewMatrix(camera),
        getViewProjectionMatrix(camera, aspect) as Mat4,
        {
            viewport: resolveCameraViewport(camera, canvas.width, canvas.height),
            backingWidth: canvas.width,
            backingHeight: canvas.height,
            cssWidth: canvas.clientWidth,
            cssHeight: canvas.clientHeight,
        },
    );
    return { x: r.cssX, y: r.cssY };
}

describe("trackScreenShift", () => {
    const canvas = makeCanvas(800, 600, 400, 300);

    it("reports zero shift when nothing has changed", () => {
        const cam = createFreeCamera({ x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 });
        const t = trackScreenShift(cam, canvas);
        expect(t.shift({ x: 1, y: 2, z: 3 })).toEqual({ dx: 0, dy: 0 });
    });

    it("keeps a point on the look-at target at the canvas centre through a fov zoom", () => {
        const cam: FreeCamera = createFreeCamera({ x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 });
        const t = trackScreenShift(cam, canvas);
        cam.fov = 0.4;
        const s = t.shift({ x: 0, y: 0, z: 0 });
        expect(Math.abs(s.dx)).toBeLessThan(1e-9);
        expect(Math.abs(s.dy)).toBeLessThan(1e-9);
    });

    it("moves an off-axis point away from the centre when the fov narrows", () => {
        const cam = createFreeCamera({ x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 });
        const t = trackScreenShift(cam, canvas);
        const p = { x: 2, y: 1, z: 0 };
        cam.fov = 0.4;
        const s = t.shift(p);
        // Narrowing the fov pushes the point outward from the centre (right and up).
        expect(s.dx).toBeGreaterThan(0);
        expect(s.dy).toBeLessThan(0); // y is down on screen, so up in world means negative dy
    });

    it("matches the engine's own projection for a sideways move", () => {
        const cam = createFreeCamera({ x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 });
        const t = trackScreenShift(cam, canvas);
        const p = { x: 1, y: 0.5, z: 2 };
        const before = engineCss(cam, canvas, p);
        cam.position.x = 0.75;
        cam.target.x = 0.75;
        const after = engineCss(cam, canvas, p);
        const s = t.shift(p);
        expect(s.dx).toBeCloseTo(after.x - before.x, 9);
        expect(s.dy).toBeCloseTo(after.y - before.y, 9);
    });

    it("matches the engine for a turn plus zoom plus move, across a mark", () => {
        const cam = createFreeCamera({ x: 3, y: 2, z: -12 }, { x: 0.5, y: 0, z: 1 });
        const t = trackScreenShift(cam, canvas);
        const p = { x: -1, y: 0.25, z: 4 };
        const markCss = engineCss(cam, canvas, p);

        // Turn the camera, move it, and change the fov.
        cam.target.x = -2;
        cam.target.y = 1;
        cam.position.y = 3.5;
        cam.position.z = -9;
        cam.fov = 1.1;
        const nowCss = engineCss(cam, canvas, p);

        const s = t.shift(p);
        expect(s.dx).toBeCloseTo(nowCss.x - markCss.x, 8);
        expect(s.dy).toBeCloseTo(nowCss.y - markCss.y, 8);
    });

    it("measures from the last mark, not from construction", () => {
        const cam = createFreeCamera({ x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 });
        const t = trackScreenShift(cam, canvas);
        const p = { x: 1, y: 1, z: 0 };
        cam.position.x = 1;
        cam.target.x = 1;
        t.mark();
        const markCss = engineCss(cam, canvas, p);
        cam.position.x = 1.5;
        cam.target.x = 1.5;
        const nowCss = engineCss(cam, canvas, p);
        const s = t.shift(p);
        expect(s.dx).toBeCloseTo(nowCss.x - markCss.x, 8);
        expect(s.dy).toBeCloseTo(nowCss.y - markCss.y, 8);
    });

    it("gives the same answer with floating origin active (translation rebuilt, not dropped)", () => {
        const plain = createFreeCamera({ x: 5, y: 1, z: -8 }, { x: 5, y: 0, z: 0 });
        const fo = createFreeCamera({ x: 5, y: 1, z: -8 }, { x: 5, y: 0, z: 0 });
        (fo as unknown as { _useFloatingOrigin: boolean })._useFloatingOrigin = true;
        const tp = trackScreenShift(plain, canvas);
        const tf = trackScreenShift(fo, canvas);
        const p = { x: 5.7, y: -0.3, z: 2 };

        for (const c of [plain, fo]) {
            c.position.x = 5.6;
            c.target.x = 5.6;
            c.fov = 0.9;
        }
        const a = tp.shift(p);
        const b = tf.shift(p);
        expect(b.dx).toBeCloseTo(a.dx, 9);
        expect(b.dy).toBeCloseTo(a.dy, 9);
    });

    it("uses CSS pixels for a canvas whose backing store is scaled by DPR", () => {
        const hiDpi = makeCanvas(1600, 1200, 400, 300);
        const lowDpi = makeCanvas(800, 600, 400, 300);
        const camA = createFreeCamera({ x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 });
        const camB = createFreeCamera({ x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 });
        const tA = trackScreenShift(camA, hiDpi);
        const tB = trackScreenShift(camB, lowDpi);
        for (const c of [camA, camB]) {
            c.position.x = 0.5;
            c.target.x = 0.5;
        }
        const p = { x: 1, y: 0, z: 0 };
        const a = tA.shift(p);
        const b = tB.shift(p);
        expect(a.dx).toBeCloseTo(b.dx, 9);
        expect(a.dy).toBeCloseTo(b.dy, 9);
    });
});
