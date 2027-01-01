import { describe, expect, it } from "vitest";
import { createArcRotateCamera, setCameraLimits } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { attachLimitedOrbit } from "./limited-orbit.ts";

type Listener = (e: any) => void;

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
    const fire = (type: string, e: any) => {
        for (const fn of listeners.get(type) ?? []) fn({ preventDefault() {}, ...e });
    };
    const count = () => [...listeners.values()].reduce((n, s) => n + s.size, 0);
    return { canvas: canvas as unknown as HTMLCanvasElement, fire, count };
}

function fakeScene() {
    const _beforeRender: Array<(dt?: number) => void> = [];
    const scene = { _beforeRender } as unknown as SceneContext;
    const frame = () => {
        for (const fn of [..._beforeRender]) fn(1 / 60);
    };
    return { scene, frame, hooks: _beforeRender };
}

const touch = (identifier: number, clientX: number, clientY: number) => ({ identifier, clientX, clientY });

function setup(radius: number, min = 2, max = 10) {
    const camera = createArcRotateCamera(0, 1, radius, { x: 0, y: 0, z: 0 });
    const c = fakeCanvas();
    const s = fakeScene();
    const detach = attachLimitedOrbit(camera, c.canvas, s.scene, min, max);
    return { camera, detach, ...c, ...s };
}

describe("attachLimitedOrbit", () => {
    it("clamps a starting distance that is too large or too small immediately", () => {
        expect(setup(50).camera.radius).toBe(10);
        expect(setup(0.5).camera.radius).toBe(2);
        expect(setup(5).camera.radius).toBe(5);
    });

    it("zooms with the wheel but never goes past either bound on any frame", () => {
        const { camera, fire, frame } = setup(5);
        // a small scroll still zooms (negative deltaY moves closer)
        fire("wheel", { deltaY: -100 });
        frame();
        expect(camera.radius).toBeLessThan(5);
        expect(camera.radius).toBeGreaterThan(2);
        // scroll out hard
        for (let i = 0; i < 50; i++) fire("wheel", { deltaY: 100000 });
        for (let f = 0; f < 200; f++) {
            frame();
            expect(camera.radius).toBeGreaterThanOrEqual(2);
            expect(camera.radius).toBeLessThanOrEqual(10);
        }
        expect(camera.radius).toBe(10);
        // scroll in hard
        for (let i = 0; i < 50; i++) fire("wheel", { deltaY: -100000 });
        for (let f = 0; f < 200; f++) {
            frame();
            expect(camera.radius).toBeGreaterThanOrEqual(2);
            expect(camera.radius).toBeLessThanOrEqual(10);
        }
        expect(camera.radius).toBe(2);
    });

    it("keeps pinch zoom inside the range", () => {
        const { camera, fire } = setup(5);
        fire("touchstart", { changedTouches: [touch(1, 100, 100), touch(2, 200, 100)] });
        fire("touchmove", { changedTouches: [touch(2, 120, 100)] }); // fingers together → zoom out ×5
        expect(camera.radius).toBe(10);
        fire("touchmove", { changedTouches: [touch(2, 10100, 100)] }); // spread → zoom in ×100
        expect(camera.radius).toBe(2);
        fire("touchmove", { changedTouches: [touch(2, 150, 100)] }); // ×2 from start radius 5
        expect(camera.radius).toBeCloseTo(10);
        fire("touchmove", { changedTouches: [touch(2, 300, 100)] });
        expect(camera.radius).toBeCloseTo(2.5);
    });

    it("still orbits on drag", () => {
        const { camera, fire, frame } = setup(5);
        const alpha = camera.alpha;
        fire("pointerdown", { button: 0, pointerType: "mouse", pointerId: 1, clientX: 0, clientY: 0 });
        fire("pointermove", { pointerId: 1, clientX: 200, clientY: 0 });
        frame();
        expect(camera.alpha).not.toBe(alpha);
    });

    it("detaches all listeners and per-frame hooks and stops clamping", () => {
        const { camera, detach, count, hooks, fire, frame } = setup(5);
        expect(count()).toBeGreaterThan(0);
        expect(hooks.length).toBe(1);
        detach();
        detach();
        expect(count()).toBe(0);
        expect(hooks.length).toBe(0);
        expect(camera.lowerRadiusLimit).toBeUndefined();
        expect(camera.upperRadiusLimit).toBeUndefined();
        expect((camera as any)._clampToLimits).toBeUndefined();
        camera.radius = 100;
        expect(camera.radius).toBe(100);
        fire("wheel", { deltaY: 100 });
        frame();
        expect(camera.radius).toBe(100);
    });

    it("restores earlier limits on detach", () => {
        const camera: ArcRotateCamera = createArcRotateCamera(0, 1, 5, { x: 0, y: 0, z: 0 });
        setCameraLimits(camera, { upperBetaLimit: 1.2, lowerRadiusLimit: 1, upperRadiusLimit: 50 });
        const { canvas } = fakeCanvas();
        const { scene } = fakeScene();
        const detach = attachLimitedOrbit(camera, canvas, scene, 3, 8);
        camera.beta = 2; // earlier beta limit still enforced while attached
        expect(camera.beta).toBe(1.2);
        camera.radius = 20;
        expect(camera.radius).toBe(8);
        detach();
        expect(camera.lowerRadiusLimit).toBe(1);
        expect(camera.upperRadiusLimit).toBe(50);
        camera.radius = 100;
        expect(camera.radius).toBe(50);
        camera.beta = 2;
        expect(camera.beta).toBe(1.2);
    });

    it("rejects an inverted range", () => {
        const camera = createArcRotateCamera(0, 1, 5, { x: 0, y: 0, z: 0 });
        const { canvas } = fakeCanvas();
        const { scene } = fakeScene();
        expect(() => attachLimitedOrbit(camera, canvas, scene, 10, 2)).toThrow(RangeError);
    });
});
