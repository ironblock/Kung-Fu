import { describe, expect, it } from "vitest";
import { attachControl, createArcRotateCamera } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { attachFastOrbit } from "./fast-orbit";

type Handler = (e: any) => void;

/** Minimal canvas stand-in that records listeners so tests can fire events and count them. */
function fakeCanvas() {
    const listeners = new Map<string, Set<Handler>>();
    const canvas = {
        addEventListener(type: string, fn: Handler) {
            if (!listeners.has(type)) listeners.set(type, new Set());
            listeners.get(type)!.add(fn);
        },
        removeEventListener(type: string, fn: Handler) {
            listeners.get(type)?.delete(fn);
        },
        setPointerCapture() {},
        releasePointerCapture() {},
        fire(type: string, e: any) {
            for (const fn of [...(listeners.get(type) ?? [])]) fn(e);
        },
        listenerCount() {
            let n = 0;
            for (const set of listeners.values()) n += set.size;
            return n;
        },
    };
    return canvas;
}

function fakeScene() {
    const scene = { _beforeRender: [] as Array<() => void> };
    return scene;
}

function asScene(s: ReturnType<typeof fakeScene>): SceneContext {
    return s as unknown as SceneContext;
}

function makeCamera(): ArcRotateCamera {
    return createArcRotateCamera(0.3, Math.PI / 2.5, 10, { x: 0, y: 0, z: 0 } as any);
}

/** Runs the library's per-frame hooks for `frames` frames. */
function runFrames(scene: ReturnType<typeof fakeScene>, frames: number) {
    for (let i = 0; i < frames; i++) for (const fn of [...scene._beforeRender]) fn();
}

function drag(canvas: ReturnType<typeof fakeCanvas>, dx: number, dy: number, pointerType = "mouse") {
    const base = { pointerId: 1, button: 0, pointerType, clientX: 100, clientY: 100 };
    canvas.fire("pointerdown", { ...base });
    canvas.fire("pointermove", { ...base, clientX: 100 + dx, clientY: 100 + dy });
    canvas.fire("pointerup", { ...base, clientX: 100 + dx, clientY: 100 + dy });
}

describe("attachFastOrbit", () => {
    it("turns the camera exactly twice as far as the library default for the same drag", () => {
        const refCam = makeCamera();
        const refCanvas = fakeCanvas();
        const refScene = fakeScene();
        const detachRef = attachControl(refCam, refCanvas as any, refScene as any);
        drag(refCanvas, 37, -23);

        const fastCam = makeCamera();
        const fastCanvas = fakeCanvas();
        const fastScene = fakeScene();
        const detachFast = attachFastOrbit(fastCam, fastCanvas as any, asScene(fastScene));
        drag(fastCanvas, 37, -23);

        expect(fastCam.inertialAlphaOffset).toBeCloseTo(2 * refCam.inertialAlphaOffset, 12);
        expect(fastCam.inertialBetaOffset).toBeCloseTo(2 * refCam.inertialBetaOffset, 12);
        expect(refCam.inertialAlphaOffset).not.toBe(0);
        expect(refCam.inertialBetaOffset).not.toBe(0);

        detachRef();
        detachFast();
    });

    it("doubles the glide after release, so the total turn is twice the library's", () => {
        const refCam = makeCamera();
        const refCanvas = fakeCanvas();
        const refScene = fakeScene();
        const detachRef = attachControl(refCam, refCanvas as any, refScene as any);
        const refA0 = refCam.alpha, refB0 = refCam.beta;
        drag(refCanvas, 200, 30);
        runFrames(refScene, 600);

        const fastCam = makeCamera();
        const fastCanvas = fakeCanvas();
        const fastScene = fakeScene();
        const detachFast = attachFastOrbit(fastCam, fastCanvas as any, asScene(fastScene));
        const fastA0 = fastCam.alpha, fastB0 = fastCam.beta;
        drag(fastCanvas, 200, 30);
        runFrames(fastScene, 600);

        const refAlpha = refCam.alpha - refA0, refBeta = refCam.beta - refB0;
        const fastAlpha = fastCam.alpha - fastA0, fastBeta = fastCam.beta - fastB0;
        // The library stops glide once a per-frame offset drops below 0.001 rad, so
        // the ratio is 2 only up to that cutoff. Allow for it.
        expect(Math.abs(fastAlpha - 2 * refAlpha)).toBeLessThan(0.02);
        expect(Math.abs(fastBeta - 2 * refBeta)).toBeLessThan(0.02);
        expect(refAlpha).not.toBe(0);

        detachRef();
        detachFast();
    });

    it("doubles touch-drag rotation too", () => {
        const refCam = makeCamera();
        const refCanvas = fakeCanvas();
        const detachRef = attachControl(refCam, refCanvas as any, undefined);
        drag(refCanvas, 15, 9, "touch");

        const fastCam = makeCamera();
        const fastCanvas = fakeCanvas();
        const detachFast = attachFastOrbit(fastCam, fastCanvas as any, asScene(fakeScene()));
        drag(fastCanvas, 15, 9, "touch");

        expect(fastCam.inertialAlphaOffset).toBeCloseTo(2 * refCam.inertialAlphaOffset, 12);
        expect(fastCam.inertialBetaOffset).toBeCloseTo(2 * refCam.inertialBetaOffset, 12);

        detachRef();
        detachFast();
    });

    it("leaves wheel zoom exactly as the library does it", () => {
        const refCam = makeCamera();
        const refCanvas = fakeCanvas();
        const detachRef = attachControl(refCam, refCanvas as any, undefined);
        refCanvas.fire("wheel", { deltaY: 120, preventDefault() {} });

        const fastCam = makeCamera();
        const fastCanvas = fakeCanvas();
        const detachFast = attachFastOrbit(fastCam, fastCanvas as any, asScene(fakeScene()));
        fastCanvas.fire("wheel", { deltaY: 120, preventDefault() {} });

        expect(fastCam.inertialRadiusOffset).toBe(refCam.inertialRadiusOffset);
        expect(fastCam.inertialRadiusOffset).not.toBe(0);

        detachRef();
        detachFast();
    });

    it("cleans up: no canvas listeners, no per-frame hooks, and the original sensibility is restored", () => {
        const cam = makeCamera();
        const originalSensibility = cam.angularSensibility;
        const canvas = fakeCanvas();
        const scene = fakeScene();
        const detach = attachFastOrbit(cam, canvas as any, asScene(scene));

        expect(canvas.listenerCount()).toBeGreaterThan(0);
        expect(scene._beforeRender.length).toBe(1);
        expect(cam.angularSensibility).toBe(originalSensibility / 2);

        detach();
        expect(canvas.listenerCount()).toBe(0);
        expect(scene._beforeRender.length).toBe(0);
        expect(cam.angularSensibility).toBe(originalSensibility);

        // Idempotent.
        expect(() => detach()).not.toThrow();
        expect(cam.angularSensibility).toBe(originalSensibility);
    });

    it("does not overwrite a sensibility the caller changed while attached", () => {
        const cam = makeCamera();
        const canvas = fakeCanvas();
        const detach = attachFastOrbit(cam, canvas as any, asScene(fakeScene()));
        cam.angularSensibility = 700;
        detach();
        expect(cam.angularSensibility).toBe(700);
    });
});
