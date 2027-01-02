import { describe, expect, it } from "vitest";
import { attachControl } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { attachFastOrbit } from "./fast-orbit";

function makeCanvas() {
    const target = new EventTarget();
    const canvas = Object.assign(target, {
        setPointerCapture() {},
        releasePointerCapture() {},
    });
    return canvas as unknown as HTMLCanvasElement;
}

function pointer(type: string, x: number, y: number, button = 0) {
    const e = new Event(type, { cancelable: true }) as Event & Record<string, unknown>;
    Object.assign(e, { clientX: x, clientY: y, button, pointerId: 1, pointerType: "mouse" });
    return e;
}

function makeCamera(): ArcRotateCamera {
    return {
        alpha: 0,
        beta: 1,
        radius: 10,
        target: { x: 0, y: 0, z: 0 },
        inertia: 0.9,
        panningInertia: 0.9,
        angularSensibility: 1000,
        panningSensibility: 50,
        wheelPrecision: 3,
        inertialAlphaOffset: 0,
        inertialBetaOffset: 0,
        inertialRadiusOffset: 0,
        inertialPanningX: 0,
        inertialPanningY: 0,
    } as unknown as ArcRotateCamera;
}

function makeScene() {
    const scene = { _beforeRender: [] as (() => void)[] };
    return { scene: scene as unknown as SceneContext, frames: scene._beforeRender };
}

function runFrames(frames: (() => void)[], n: number) {
    for (let i = 0; i < n; i++) for (const f of [...frames]) f();
}

describe("attachFastOrbit", () => {
    it("turns twice as far as the default controls for the same drag, both axes", () => {
        for (const [dx, dy] of [
            [12, 0],
            [0, 7],
            [-9, 5],
        ]) {
            const baseCam = makeCamera();
            const baseCanvas = makeCanvas();
            const base = makeScene();
            attachControl(baseCam, baseCanvas, base.scene);
            baseCanvas.dispatchEvent(pointer("pointerdown", 100, 100));
            baseCanvas.dispatchEvent(pointer("pointermove", 100 + dx, 100 + dy));
            baseCanvas.dispatchEvent(pointer("pointerup", 100 + dx, 100 + dy));

            const fastCam = makeCamera();
            const fastCanvas = makeCanvas();
            const fast = makeScene();
            attachFastOrbit(fastCam, fastCanvas, fast.scene);
            fastCanvas.dispatchEvent(pointer("pointerdown", 100, 100));
            fastCanvas.dispatchEvent(pointer("pointermove", 100 + dx, 100 + dy));
            fastCanvas.dispatchEvent(pointer("pointerup", 100 + dx, 100 + dy));

            expect(fastCam.inertialAlphaOffset).toBeCloseTo(2 * baseCam.inertialAlphaOffset, 12);
            expect(fastCam.inertialBetaOffset).toBeCloseTo(2 * baseCam.inertialBetaOffset, 12);
        }
    });

    it("keeps the glide at twice the default after release", () => {
        const baseCam = makeCamera();
        const baseCanvas = makeCanvas();
        const base = makeScene();
        attachControl(baseCam, baseCanvas, base.scene);
        baseCanvas.dispatchEvent(pointer("pointerdown", 0, 0));
        baseCanvas.dispatchEvent(pointer("pointermove", 30, 20));
        baseCanvas.dispatchEvent(pointer("pointerup", 30, 20));
        const a0 = baseCam.alpha, b0 = baseCam.beta;
        runFrames(base.frames, 30);

        const fastCam = makeCamera();
        const fastCanvas = makeCanvas();
        const fast = makeScene();
        attachFastOrbit(fastCam, fastCanvas, fast.scene);
        fastCanvas.dispatchEvent(pointer("pointerdown", 0, 0));
        fastCanvas.dispatchEvent(pointer("pointermove", 30, 20));
        fastCanvas.dispatchEvent(pointer("pointerup", 30, 20));
        const fa0 = fastCam.alpha, fb0 = fastCam.beta;
        runFrames(fast.frames, 30);

        expect(baseCam.alpha - a0).not.toBe(0);
        expect(fastCam.alpha - fa0).toBeCloseTo(2 * (baseCam.alpha - a0), 10);
        expect(fastCam.beta - fb0).toBeCloseTo(2 * (baseCam.beta - b0), 10);
    });

    it("leaves wheel zoom identical to the default", () => {
        const wheel = (canvas: HTMLCanvasElement) => {
            const e = new Event("wheel", { cancelable: true }) as Event & { deltaY: number };
            e.deltaY = 120;
            canvas.dispatchEvent(e);
        };
        const baseCam = makeCamera();
        const baseCanvas = makeCanvas();
        const base = makeScene();
        attachControl(baseCam, baseCanvas, base.scene);
        wheel(baseCanvas);

        const fastCam = makeCamera();
        const fastCanvas = makeCanvas();
        const fast = makeScene();
        attachFastOrbit(fastCam, fastCanvas, fast.scene);
        wheel(fastCanvas);

        expect(fastCam.inertialRadiusOffset).toBe(baseCam.inertialRadiusOffset);
    });

    it("does not modify the camera's own angularSensibility, and follows later changes", () => {
        const cam = makeCamera();
        const canvas = makeCanvas();
        const { scene } = makeScene();
        attachFastOrbit(cam, canvas, scene);
        canvas.dispatchEvent(pointer("pointerdown", 0, 0));
        canvas.dispatchEvent(pointer("pointermove", 10, 0));
        expect(cam.angularSensibility).toBe(1000);

        cam.angularSensibility = 500;
        canvas.dispatchEvent(pointer("pointermove", 20, 0));
        // 10px at sensibility 500 halved -> 250 -> 10/250 = 0.04 in the second move
        expect(cam.inertialAlphaOffset).toBeCloseTo(-(10 / 1000 * 2) - 10 / 250, 12);
    });

    it("removes all canvas listeners and the per-frame hook on cleanup", () => {
        const cam = makeCamera();
        const canvas = makeCanvas();
        const { scene, frames } = makeScene();
        const detach = attachFastOrbit(cam, canvas, scene);
        expect(frames.length).toBe(1);

        detach();
        expect(frames.length).toBe(0);

        // After detach, pointer input must no longer change the camera.
        canvas.dispatchEvent(pointer("pointerdown", 0, 0));
        canvas.dispatchEvent(pointer("pointermove", 50, 50));
        expect(cam.inertialAlphaOffset).toBe(0);
        expect(cam.inertialBetaOffset).toBe(0);

        // Idempotent.
        expect(() => detach()).not.toThrow();
    });
});
