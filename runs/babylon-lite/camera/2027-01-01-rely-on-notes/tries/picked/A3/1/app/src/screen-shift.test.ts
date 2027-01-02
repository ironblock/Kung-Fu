import { describe, expect, it } from "vitest";
import {
    createArcRotateCamera,
    getCameraPosition,
    getEffectiveAspectRatio,
    getViewMatrix,
    getViewProjectionMatrix,
    projectWorldToScreen,
    resolveCameraViewport,
} from "@babylonjs/lite";
import type { Camera } from "@babylonjs/lite";
import { trackScreenShift } from "./screen-shift";

type Vec = { x: number; y: number; z: number };

function fakeCanvas(cssWidth: number, cssHeight: number, dpr = 1): HTMLCanvasElement {
    return {
        width: Math.round(cssWidth * dpr),
        height: Math.round(cssHeight * dpr),
        clientWidth: cssWidth,
        clientHeight: cssHeight,
    } as unknown as HTMLCanvasElement;
}

function makeCamera(): Camera {
    return createArcRotateCamera(0.3, 1.1, 10, { x: 0, y: 0, z: 0 }) as unknown as Camera;
}

/** Reference: project with freshly copied matrices, using the stateless helper. */
function screenAt(camera: Camera, canvas: HTMLCanvasElement, p: Vec): { x: number; y: number } {
    const aspect = getEffectiveAspectRatio(camera, canvas.width, canvas.height);
    const viewport = resolveCameraViewport(camera, canvas.width, canvas.height);
    const view = Array.from(getViewMatrix(camera));
    const vp = Array.from(getViewProjectionMatrix(camera, aspect));
    const isFo = (camera as Camera & { _useFloatingOrigin?: boolean })._useFloatingOrigin === true;
    const r = projectWorldToScreen(p, view as never, vp as never, {
        viewport,
        backingWidth: canvas.width,
        backingHeight: canvas.height,
        cssWidth: canvas.clientWidth,
        cssHeight: canvas.clientHeight,
        worldOrigin: isFo ? getCameraPosition(camera) : undefined,
    });
    return { x: r.cssX, y: r.cssY };
}

describe("trackScreenShift", () => {
    it("reports zero shift when nothing moved", () => {
        const cam = makeCamera();
        const canvas = fakeCanvas(800, 600);
        const t = trackScreenShift(cam, canvas);
        expect(t.shift({ x: 0.5, y: 0.2, z: 0 })).toEqual({ dx: 0, dy: 0 });
    });

    it("matches the fresh reference after a zoom", () => {
        const cam = makeCamera() as unknown as { radius: number } & Camera;
        const canvas = fakeCanvas(800, 600);
        const p = { x: 0.8, y: 0.3, z: 0.2 };
        const t = trackScreenShift(cam, canvas);
        const before = screenAt(cam, canvas, p);
        cam.radius = 6;
        const after = screenAt(cam, canvas, p);
        const s = t.shift(p);
        expect(s.dx).toBeCloseTo(after.x - before.x, 6);
        expect(s.dy).toBeCloseTo(after.y - before.y, 6);
    });

    it("handles a field-of-view change", () => {
        const cam = makeCamera();
        const canvas = fakeCanvas(800, 600);
        const p = { x: 0.8, y: 0.3, z: 0.2 };
        const t = trackScreenShift(cam, canvas);
        const before = screenAt(cam, canvas, p);
        cam.fov = 0.5;
        const after = screenAt(cam, canvas, p);
        const s = t.shift(p);
        expect(s.dx).toBeCloseTo(after.x - before.x, 6);
        expect(s.dy).toBeCloseTo(after.y - before.y, 6);
    });

    it("measures from the last mark, and repeated shifts do not disturb it", () => {
        const cam = makeCamera() as unknown as { alpha: number } & Camera;
        const canvas = fakeCanvas(640, 480);
        const p = { x: 1.2, y: -0.4, z: 0.6 };
        const t = trackScreenShift(cam, canvas);
        cam.alpha = 0.6;
        t.mark();
        const markedAt = screenAt(cam, canvas, p);
        // Several camera states in between, with shifts read along the way.
        cam.alpha = 0.9;
        const s1 = t.shift(p);
        const s1again = t.shift(p);
        expect(s1again).toEqual(s1);
        cam.alpha = 1.4;
        cam.fov = 0.9;
        const s2 = t.shift(p);
        const now = screenAt(cam, canvas, p);
        expect(s2.dx).toBeCloseTo(now.x - markedAt.x, 6);
        expect(s2.dy).toBeCloseTo(now.y - markedAt.y, 6);
        t.mark();
        expect(t.shift(p)).toEqual({ dx: 0, dy: 0 });
    });

    it("reports CSS pixels when the backing store is scaled by devicePixelRatio", () => {
        const camA = makeCamera() as unknown as { radius: number } & Camera;
        const camB = makeCamera() as unknown as { radius: number } & Camera;
        const p = { x: 0.8, y: 0.3, z: 0.2 };
        const c1 = fakeCanvas(800, 600, 1);
        const c2 = fakeCanvas(800, 600, 2);
        const t1 = trackScreenShift(camA, c1);
        const t2 = trackScreenShift(camB, c2);
        camA.radius = 6;
        camB.radius = 6;
        const s1 = t1.shift(p);
        const s2 = t2.shift(p);
        expect(s2.dx).toBeCloseTo(s1.dx, 6);
        expect(s2.dy).toBeCloseTo(s1.dy, 6);
    });

    it("gives the same CSS shift under floating-origin matrices", () => {
        const camA = makeCamera() as unknown as { radius: number } & Camera;
        const camB = makeCamera() as unknown as { radius: number } & Camera;
        (camB as Camera & { _useFloatingOrigin?: boolean })._useFloatingOrigin = true;
        const canvas = fakeCanvas(800, 600);
        const p = { x: 0.8, y: 0.3, z: 0.2 };
        const tA = trackScreenShift(camA, canvas);
        const tB = trackScreenShift(camB, canvas);
        camA.radius = 6;
        camB.radius = 6;
        const a = tA.shift(p);
        const b = tB.shift(p);
        expect(b.dx).toBeCloseTo(a.dx, 5);
        expect(b.dy).toBeCloseTo(a.dy, 5);
    });
});
