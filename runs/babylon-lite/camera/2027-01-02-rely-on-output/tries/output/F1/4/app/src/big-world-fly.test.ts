import { describe, expect, it } from "vitest";
import { attachFreeControl } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";
import { attachBigWorldFly } from "./big-world-fly";

type Listener = (event: any) => void;

function makeCanvas() {
    const listeners = new Map<string, Set<Listener>>();
    const canvas = {
        tabIndex: -1,
        hasAttribute: (_name: string) => false,
        setPointerCapture: (_id: number) => {},
        releasePointerCapture: (_id: number) => {},
        addEventListener(type: string, fn: Listener) {
            if (!listeners.has(type)) listeners.set(type, new Set());
            listeners.get(type)!.add(fn);
        },
        removeEventListener(type: string, fn: Listener) {
            listeners.get(type)?.delete(fn);
        },
        dispatch(type: string, event: object) {
            for (const fn of [...(listeners.get(type) ?? [])]) fn(event);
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
    const beforeRender: Array<(dt: number) => void> = [];
    return {
        _beforeRender: beforeRender,
        frame(dt: number) {
            for (const fn of [...beforeRender]) fn(dt);
        },
    };
}

function makeCamera() {
    return {
        position: { x: 0, y: 0, z: 0 },
        target: { set(_x: number, _y: number, _z: number) {} },
        speed: 2,
        angularSensitivity: 2000,
        inertia: 0.9,
        _yaw: 0,
        _pitch: 0,
    };
}

const FRAME_MS = 1000 / 60;

describe("attachBigWorldFly", () => {
    it.each(["KeyW", "KeyS", "KeyA", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", "PageUp", "ShiftLeft", "ShiftRight", "PageDown"])(
        "moves 20x as far as the library default while %s is held",
        (code) => {
            const baseCam = makeCamera();
            const baseCanvas = makeCanvas();
            const baseScene = makeScene();
            attachFreeControl(baseCam as unknown as FreeCamera, baseCanvas as unknown as HTMLCanvasElement, baseScene as unknown as SceneContext);

            const bigCam = makeCamera();
            const bigCanvas = makeCanvas();
            const bigScene = makeScene();
            attachBigWorldFly(bigCam as unknown as FreeCamera, bigCanvas as unknown as HTMLCanvasElement, bigScene as unknown as SceneContext);

            baseCanvas.dispatch("keydown", { code });
            bigCanvas.dispatch("keydown", { code });
            for (let i = 0; i < 30; i++) {
                baseScene.frame(FRAME_MS);
                bigScene.frame(FRAME_MS);
            }

            expect(bigCam.position.x).toBeCloseTo(20 * baseCam.position.x, 6);
            expect(bigCam.position.y).toBeCloseTo(20 * baseCam.position.y, 6);
            expect(bigCam.position.z).toBeCloseTo(20 * baseCam.position.z, 6);
            // Make sure the key actually moved something, so the check above means something.
            expect(Math.abs(baseCam.position.x) + Math.abs(baseCam.position.y) + Math.abs(baseCam.position.z)).toBeGreaterThan(0.1);
        },
    );

    it("keeps mouse look identical to the library default", () => {
        const baseCam = makeCamera();
        const baseCanvas = makeCanvas();
        const baseScene = makeScene();
        attachFreeControl(baseCam as unknown as FreeCamera, baseCanvas as unknown as HTMLCanvasElement, baseScene as unknown as SceneContext);

        const bigCam = makeCamera();
        const bigCanvas = makeCanvas();
        const bigScene = makeScene();
        attachBigWorldFly(bigCam as unknown as FreeCamera, bigCanvas as unknown as HTMLCanvasElement, bigScene as unknown as SceneContext);

        for (const [canvas, scene] of [
            [baseCanvas, baseScene],
            [bigCanvas, bigScene],
        ] as const) {
            canvas.dispatch("pointerdown", { button: 0, pointerId: 1, clientX: 100, clientY: 100 });
            canvas.dispatch("pointermove", { clientX: 160, clientY: 130 });
            canvas.dispatch("pointermove", { clientX: 200, clientY: 90 });
            canvas.dispatch("pointerup", { pointerId: 1 });
            for (let i = 0; i < 400; i++) scene.frame(FRAME_MS);
        }

        expect(Math.abs(baseCam._yaw)).toBeGreaterThan(0.001);
        expect(bigCam._yaw).toBe(baseCam._yaw);
        expect(bigCam._pitch).toBe(baseCam._pitch);
    });

    it("removes its listeners and per-frame hook on cleanup", () => {
        const cam = makeCamera();
        const canvas = makeCanvas();
        const scene = makeScene();
        const before = canvas.listenerCount();

        const cleanup = attachBigWorldFly(cam as unknown as FreeCamera, canvas as unknown as HTMLCanvasElement, scene as unknown as SceneContext);
        expect(canvas.listenerCount()).toBeGreaterThan(before);
        expect(scene._beforeRender.length).toBe(1);

        canvas.dispatch("keydown", { code: "KeyW" });
        scene.frame(FRAME_MS);
        const movedBeforeCleanup = cam.position.z;
        expect(movedBeforeCleanup).not.toBe(0);

        cleanup();
        expect(canvas.listenerCount()).toBe(before);
        expect(scene._beforeRender.length).toBe(0);

        scene.frame(FRAME_MS);
        expect(cam.position.z).toBe(movedBeforeCleanup);
    });
});
