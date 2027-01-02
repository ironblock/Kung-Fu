import { describe, expect, it } from "vitest";
import { attachControl, createArcRotateCamera } from "@babylonjs/lite";
import type { SceneContext } from "@babylonjs/lite";
import { attachFastOrbit } from "./fast-orbit";

type Hook = () => void;

function makeCanvas(): HTMLCanvasElement {
    const canvas = new EventTarget();
    return Object.assign(canvas, {
        setPointerCapture() {},
        releasePointerCapture() {},
    }) as unknown as HTMLCanvasElement;
}

function makeScene(): SceneContext & { _beforeRender: Hook[] } {
    return { _beforeRender: [] as Hook[] } as unknown as SceneContext & { _beforeRender: Hook[] };
}

function fire(canvas: HTMLCanvasElement, type: string, props: Record<string, unknown> = {}): void {
    canvas.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), props));
}

function drag(canvas: HTMLCanvasElement, dx: number, dy: number): void {
    const base = { pointerId: 1, pointerType: "mouse", button: 0, clientX: 100, clientY: 100 };
    fire(canvas, "pointerdown", base);
    fire(canvas, "pointermove", { ...base, clientX: 100 + dx, clientY: 100 + dy });
    fire(canvas, "pointerup", { ...base, clientX: 100 + dx, clientY: 100 + dy });
}

function runFrames(scene: { _beforeRender: Hook[] }, frames: number): void {
    for (let i = 0; i < frames; i++) for (const hook of [...scene._beforeRender]) hook();
}

function makePair() {
    const target = { x: 0, y: 0, z: 0 };
    const baseCamera = createArcRotateCamera(0.5, 1.2, 10, target);
    const fastCamera = createArcRotateCamera(0.5, 1.2, 10, { ...target });
    const baseCanvas = makeCanvas();
    const fastCanvas = makeCanvas();
    const baseScene = makeScene();
    const fastScene = makeScene();
    attachControl(baseCamera, baseCanvas, baseScene);
    const detach = attachFastOrbit(fastCamera, fastCanvas, fastScene);
    return { baseCamera, fastCamera, baseCanvas, fastCanvas, baseScene, fastScene, detach };
}

describe("attachFastOrbit", () => {
    it("doubles the first-frame horizontal turn of a drag", () => {
        const { baseCamera, fastCamera, baseCanvas, fastCanvas } = makePair();
        drag(baseCanvas, 30, 0);
        drag(fastCanvas, 30, 0);
        expect(fastCamera.inertialAlphaOffset).toBeCloseTo(2 * baseCamera.inertialAlphaOffset, 12);
    });

    it("doubles the first-frame vertical turn of a drag", () => {
        const { baseCamera, fastCamera, baseCanvas, fastCanvas } = makePair();
        drag(baseCanvas, 0, 20);
        drag(fastCanvas, 0, 20);
        expect(fastCamera.inertialBetaOffset).toBeCloseTo(2 * baseCamera.inertialBetaOffset, 12);
    });

    it("doubles the glide after release", () => {
        const { baseCamera, fastCamera, baseCanvas, fastCanvas, baseScene, fastScene } = makePair();
        drag(baseCanvas, 300, 0);
        drag(fastCanvas, 300, 0);
        const baseStart = baseCamera.alpha;
        const fastStart = fastCamera.alpha;
        runFrames(baseScene, 300);
        runFrames(fastScene, 300);
        expect(fastCamera.alpha - fastStart).toBeCloseTo(2 * (baseCamera.alpha - baseStart), 2);
    });

    it("leaves wheel zoom unchanged", () => {
        const { baseCamera, fastCamera, baseCanvas, fastCanvas, baseScene, fastScene } = makePair();
        fire(baseCanvas, "wheel", { deltaY: 120 });
        fire(fastCanvas, "wheel", { deltaY: 120 });
        runFrames(baseScene, 60);
        runFrames(fastScene, 60);
        expect(fastCamera.radius).toBeCloseTo(baseCamera.radius, 12);
    });

    it("does not change the camera's own angularSensibility", () => {
        const { fastCamera } = makePair();
        expect(fastCamera.angularSensibility).toBe(1000);
    });

    it("cleanup removes the canvas listeners and the per-frame hook", () => {
        const target = { x: 0, y: 0, z: 0 };
        const camera = createArcRotateCamera(0.5, 1.2, 10, target);
        const canvas = makeCanvas();
        const scene = makeScene();
        const detach = attachFastOrbit(camera, canvas, scene);
        expect(scene._beforeRender.length).toBe(1);
        detach();
        expect(scene._beforeRender.length).toBe(0);
        drag(canvas, 50, 50);
        runFrames(scene, 5);
        expect(camera.alpha).toBe(0.5);
        expect(camera.beta).toBe(1.2);
        expect(camera.inertialAlphaOffset).toBe(0);
        expect(camera.inertialBetaOffset).toBe(0);
    });

    it("detach can be called more than once", () => {
        const camera = createArcRotateCamera(0.5, 1.2, 10, { x: 0, y: 0, z: 0 });
        const scene = makeScene();
        const detach = attachFastOrbit(camera, makeCanvas(), scene);
        detach();
        expect(() => detach()).not.toThrow();
    });
});
