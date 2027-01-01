import { describe, expect, it } from "vitest";
import { attachControl, createArcRotateCamera } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { attachFastOrbit } from "./fast-orbit";

type Listener = (e: any) => void;

/** Minimal canvas stand-in that records listeners so tests can dispatch events and check cleanup. */
function fakeCanvas() {
    const listeners = new Map<string, Set<Listener>>();
    const canvas = {
        addEventListener(type: string, fn: Listener) {
            if (!listeners.has(type)) listeners.set(type, new Set());
            listeners.get(type)!.add(fn);
        },
        removeEventListener(type: string, fn: Listener) {
            listeners.get(type)?.delete(fn);
        },
        setPointerCapture() {},
        releasePointerCapture() {},
    };
    const dispatch = (type: string, e: object) => {
        for (const fn of [...(listeners.get(type) ?? [])]) fn(e);
    };
    const count = () => [...listeners.values()].reduce((n, s) => n + s.size, 0);
    return { canvas: canvas as unknown as HTMLCanvasElement, dispatch, count };
}

function fakeScene() {
    return { _beforeRender: [] as Array<() => void> } as unknown as SceneContext & {
        _beforeRender: Array<() => void>;
    };
}

function newCamera(): ArcRotateCamera {
    return createArcRotateCamera(0.5, 1.0, 10, { x: 0, y: 0, z: 0 });
}

/** Drive one drag gesture with the given button, then release, and let the glide run to rest. */
function drag(
    canvasApi: ReturnType<typeof fakeCanvas>,
    scene: ReturnType<typeof fakeScene>,
    camera: ArcRotateCamera,
    button: number,
    moves: Array<[number, number]>,
) {
    canvasApi.dispatch("pointerdown", { pointerId: 1, pointerType: "mouse", button, clientX: 100, clientY: 100 });
    let x = 100;
    let y = 100;
    for (const [dx, dy] of moves) {
        x += dx;
        y += dy;
        canvasApi.dispatch("pointermove", { pointerId: 1, pointerType: "mouse", button, clientX: x, clientY: y });
    }
    canvasApi.dispatch("pointerup", { pointerId: 1, pointerType: "mouse", button: 0, clientX: x, clientY: y });
    const start = { alpha: camera.alpha, beta: camera.beta };
    for (let i = 0; i < 400; i++) for (const fn of scene._beforeRender) fn();
    return { dAlpha: camera.alpha - start.alpha, dBeta: camera.beta - start.beta };
}

describe("attachFastOrbit", () => {
    it("turns the camera twice as far as the default controls for the same mouse movement", () => {
        const moves: Array<[number, number]> = [
            [12, 0],
            [-5, 7],
            [30, -9],
        ];

        const defaultCam = newCamera();
        const defaultCanvas = fakeCanvas();
        const defaultScene = fakeScene();
        const detachDefault = attachControl(defaultCam, defaultCanvas.canvas, defaultScene);
        const base = drag(defaultCanvas, defaultScene, defaultCam, 0, moves);
        detachDefault();

        const fastCam = newCamera();
        const fastCanvas = fakeCanvas();
        const fastScene = fakeScene();
        const detachFast = attachFastOrbit(fastCam, fastCanvas.canvas, fastScene);
        const fast = drag(fastCanvas, fastScene, fastCam, 0, moves);
        detachFast();

        expect(Math.abs(base.dAlpha)).toBeGreaterThan(1e-4);
        expect(fast.dAlpha).toBeCloseTo(2 * base.dAlpha, 9);
        expect(fast.dBeta).toBeCloseTo(2 * base.dBeta, 9);
    });

    it("leaves wheel zoom identical to the default controls", () => {
        const wheel = { deltaY: 120, preventDefault() {} };

        const defaultCam = newCamera();
        const defaultCanvas = fakeCanvas();
        const defaultScene = fakeScene();
        const detachDefault = attachControl(defaultCam, defaultCanvas.canvas, defaultScene);
        defaultCanvas.dispatch("wheel", wheel);
        for (let i = 0; i < 400; i++) for (const fn of defaultScene._beforeRender) fn();
        const defaultRadius = defaultCam.radius;
        detachDefault();

        const fastCam = newCamera();
        const fastCanvas = fakeCanvas();
        const fastScene = fakeScene();
        const detachFast = attachFastOrbit(fastCam, fastCanvas.canvas, fastScene);
        fastCanvas.dispatch("wheel", wheel);
        for (let i = 0; i < 400; i++) for (const fn of fastScene._beforeRender) fn();
        detachFast();

        expect(defaultRadius).not.toBeCloseTo(10, 6);
        expect(fastCam.radius).toBeCloseTo(defaultRadius, 12);
    });

    it("does not change the camera's configured angularSensibility", () => {
        const cam = newCamera();
        const canvasApi = fakeCanvas();
        const scene = fakeScene();
        const before = cam.angularSensibility;
        const detach = attachFastOrbit(cam, canvasApi.canvas, scene);
        drag(canvasApi, scene, cam, 0, [[10, 10]]);
        detach();
        expect(cam.angularSensibility).toBe(before);
    });

    it("keeps beta inside the library's pole bounds while turning twice as far", () => {
        const cam = newCamera();
        const canvasApi = fakeCanvas();
        const scene = fakeScene();
        const detach = attachFastOrbit(cam, canvasApi.canvas, scene);
        drag(canvasApi, scene, cam, 0, [[0, -400], [0, -400]]);
        expect(cam.beta).toBeGreaterThanOrEqual(0.01 - 1e-12);
        expect(cam.beta).toBeLessThanOrEqual(Math.PI - 0.01 + 1e-12);
        detach();
    });

    it("removes all canvas listeners and the per-frame hook on cleanup", () => {
        const cam = newCamera();
        const canvasApi = fakeCanvas();
        const scene = fakeScene();
        expect(canvasApi.count()).toBe(0);

        const detach = attachFastOrbit(cam, canvasApi.canvas, scene);
        expect(canvasApi.count()).toBeGreaterThan(0);
        expect(scene._beforeRender.length).toBe(3);

        detach();
        expect(canvasApi.count()).toBe(0);
        expect(scene._beforeRender.length).toBe(0);

        detach();
        expect(canvasApi.count()).toBe(0);
        expect(scene._beforeRender.length).toBe(0);
    });
});
