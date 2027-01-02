import { describe, expect, it } from "vitest";
import { attachControl, createArcRotateCamera } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { attachFastOrbit } from "./fast-orbit";

type Handler = (e: any) => void;

/** Minimal canvas stand-in that records listeners so tests can dispatch and count them. */
function makeCanvas() {
    const listeners = new Map<string, Set<Handler>>();
    const canvas = {
        addEventListener(ev: string, h: Handler) {
            if (!listeners.has(ev)) listeners.set(ev, new Set());
            listeners.get(ev)!.add(h);
        },
        removeEventListener(ev: string, h: Handler) {
            listeners.get(ev)?.delete(h);
        },
        setPointerCapture() {},
        releasePointerCapture() {},
        dispatch(ev: string, e: Record<string, unknown>) {
            for (const h of [...(listeners.get(ev) ?? [])]) {
                h({ button: 0, pointerType: "mouse", pointerId: 1, preventDefault() {}, ...e });
            }
        },
        listenerCount() {
            let n = 0;
            for (const set of listeners.values()) n += set.size;
            return n;
        },
    };
    return canvas;
}

function makeScene() {
    const scene = { _beforeRender: [] as Array<() => void> };
    return { scene, ctx: scene as unknown as SceneContext };
}

function runFrames(scene: { _beforeRender: Array<() => void> }, n: number) {
    for (let i = 0; i < n; i++) for (const h of [...scene._beforeRender]) h();
}

function newCamera(): ArcRotateCamera {
    return createArcRotateCamera(0.5, 1.1, 10, { x: 0, y: 0, z: 0 } as any);
}

/** Drag the mouse from (10,10) to (10+dx, 10+dy), then release. */
function drag(canvas: ReturnType<typeof makeCanvas>, dx: number, dy: number) {
    canvas.dispatch("pointerdown", { clientX: 10, clientY: 10 });
    canvas.dispatch("pointermove", { clientX: 10 + dx, clientY: 10 + dy });
    canvas.dispatch("pointerup", { clientX: 10 + dx, clientY: 10 + dy });
}

describe("attachFastOrbit", () => {
    it("turns the camera exactly twice as far as the default controls during a drag", () => {
        const defaultCam = newCamera();
        const defaultCanvas = makeCanvas();
        const defaultScene = makeScene();
        attachControl(defaultCam, defaultCanvas as any, defaultScene.ctx);

        const fastCam = newCamera();
        const fastCanvas = makeCanvas();
        const fastScene = makeScene();
        attachFastOrbit(fastCam, fastCanvas as any, fastScene.ctx);

        const a0 = defaultCam.alpha, b0 = defaultCam.beta;
        const fa0 = fastCam.alpha, fb0 = fastCam.beta;

        drag(defaultCanvas, 50, 30);
        drag(fastCanvas, 50, 30);

        // The drag accumulates the same offsets in both controls; doubling happens per frame.
        expect(fastCam.inertialAlphaOffset).toBeCloseTo(defaultCam.inertialAlphaOffset, 12);
        expect(fastCam.inertialBetaOffset).toBeCloseTo(defaultCam.inertialBetaOffset, 12);

        // First frame: the drag itself turns the camera twice as far.
        runFrames(defaultScene.scene, 1);
        runFrames(fastScene.scene, 1);
        expect((fastCam.alpha - fa0) / (defaultCam.alpha - a0)).toBeCloseTo(2, 12);
        expect((fastCam.beta - fb0) / (defaultCam.beta - b0)).toBeCloseTo(2, 12);

        // Then the glide to completion: total turn is still exactly twice.
        runFrames(defaultScene.scene, 400);
        runFrames(fastScene.scene, 400);

        const dAlpha = defaultCam.alpha - a0;
        const dBeta = defaultCam.beta - b0;
        expect(Math.abs(dAlpha)).toBeGreaterThan(1e-3);
        expect(Math.abs(dBeta)).toBeGreaterThan(1e-3);
        expect((fastCam.alpha - fa0) / dAlpha).toBeCloseTo(2, 9);
        expect((fastCam.beta - fb0) / dBeta).toBeCloseTo(2, 9);
        expect(defaultCam.inertialAlphaOffset).toBe(0);
        expect(fastCam.inertialAlphaOffset).toBe(0);
    });

    it("does not change the camera's angularSensibility or other tuning", () => {
        const cam = newCamera();
        const canvas = makeCanvas();
        const { ctx } = makeScene();
        const before = { s: cam.angularSensibility, i: cam.inertia, w: cam.wheelPrecision };
        const detach = attachFastOrbit(cam, canvas as any, ctx);
        expect(cam.angularSensibility).toBe(before.s);
        expect(cam.inertia).toBe(before.i);
        expect(cam.wheelPrecision).toBe(before.w);
        detach();
        expect(cam.angularSensibility).toBe(before.s);
    });

    it("leaves wheel zoom identical to the default controls", () => {
        const defaultCam = newCamera();
        const defaultCanvas = makeCanvas();
        const defaultScene = makeScene();
        attachControl(defaultCam, defaultCanvas as any, defaultScene.ctx);

        const fastCam = newCamera();
        const fastCanvas = makeCanvas();
        const fastScene = makeScene();
        attachFastOrbit(fastCam, fastCanvas as any, fastScene.ctx);

        defaultCanvas.dispatch("wheel", { deltaY: 120, preventDefault() {} });
        fastCanvas.dispatch("wheel", { deltaY: 120, preventDefault() {} });

        expect(fastCam.inertialRadiusOffset).toBe(defaultCam.inertialRadiusOffset);
        runFrames(defaultScene.scene, 200);
        runFrames(fastScene.scene, 200);
        expect(fastCam.radius).toBeCloseTo(defaultCam.radius, 12);
    });

    it("cleanup removes every canvas listener and every per-frame hook", () => {
        const cam = newCamera();
        const canvas = makeCanvas();
        const { scene, ctx } = makeScene();

        expect(canvas.listenerCount()).toBe(0);
        const detach = attachFastOrbit(cam, canvas as any, ctx);
        expect(canvas.listenerCount()).toBeGreaterThan(0);
        // Our before-hook, the library's inertia step, and our after-hook.
        expect(scene._beforeRender.length).toBe(3);

        detach();
        expect(canvas.listenerCount()).toBe(0);
        expect(scene._beforeRender.length).toBe(0);

        // Second call is a no-op, and input after detach does nothing.
        expect(() => detach()).not.toThrow();
        drag(canvas, 50, 30);
        expect(cam.inertialAlphaOffset).toBe(0);
        expect(cam.inertialBetaOffset).toBe(0);
        runFrames(scene, 3);
        expect(cam.inertialAlphaOffset).toBe(0);
    });

    it("leaves other scene hooks alone on cleanup", () => {
        const cam = newCamera();
        const canvas = makeCanvas();
        const { scene, ctx } = makeScene();
        const other = () => {};
        scene._beforeRender.push(other);
        const detach = attachFastOrbit(cam, canvas as any, ctx);
        detach();
        expect(scene._beforeRender).toEqual([other]);
    });
});
