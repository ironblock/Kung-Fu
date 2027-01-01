import { describe, expect, it } from "vitest";
import { createArcRotateCamera, setCameraLimits } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { attachLimitedOrbit } from "./limited-orbit.ts";

type Listener = (e: any) => void;

/** Minimal canvas stand-in that records listeners and lets tests dispatch events. */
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

/** Scene stand-in exposing only the per-frame list the controls use. */
function fakeScene() {
    const scene = { _beforeRender: [] as Array<(dt: number) => void> };
    const frame = () => {
        for (const cb of [...scene._beforeRender]) cb(16);
    };
    return { scene: scene as unknown as SceneContext, list: scene._beforeRender, frame };
}

const touch = (id: number, x: number, y: number) => ({ identifier: id, clientX: x, clientY: y });

function makeCamera(radius: number): ArcRotateCamera {
    return createArcRotateCamera(0, 1, radius, { x: 0, y: 0, z: 0 } as any);
}

describe("attachLimitedOrbit", () => {
    it("clamps a camera that starts out of range immediately", () => {
        const far = makeCamera(100);
        const near = makeCamera(0.5);
        const a = fakeCanvas(), b = fakeCanvas();
        attachLimitedOrbit(far, a.canvas, fakeScene().scene, 2, 20);
        attachLimitedOrbit(near, b.canvas, fakeScene().scene, 2, 20);
        expect(far.radius).toBe(20);
        expect(near.radius).toBe(2);
    });

    it("zooms with the wheel but never leaves the range, and reverses at once", () => {
        const cam = makeCamera(10);
        const { canvas, fire } = fakeCanvas();
        const { scene, frame } = fakeScene();
        attachLimitedOrbit(cam, canvas, scene, 2, 20);

        fire("wheel", { deltaY: -100 });
        frame();
        expect(cam.radius).toBeLessThan(10); // zoom works

        for (let i = 0; i < 200; i++) {
            fire("wheel", { deltaY: -100000 });
            frame();
            expect(cam.radius).toBeGreaterThanOrEqual(2);
            expect(cam.radius).toBeLessThanOrEqual(20);
        }
        expect(cam.radius).toBe(2);

        fire("wheel", { deltaY: 100 });
        frame();
        expect(cam.radius).toBeGreaterThan(2); // no stored momentum pushing into the wall

        for (let i = 0; i < 200; i++) {
            fire("wheel", { deltaY: 100000 });
            frame();
            expect(cam.radius).toBeGreaterThanOrEqual(2);
            expect(cam.radius).toBeLessThanOrEqual(20);
        }
        expect(cam.radius).toBe(20);
    });

    it("keeps pinch zoom in range, even between frames", () => {
        const cam = makeCamera(10);
        const { canvas, fire } = fakeCanvas();
        const { scene } = fakeScene();
        attachLimitedOrbit(cam, canvas, scene, 2, 20);

        fire("touchstart", { changedTouches: [touch(1, 100, 100), touch(2, 200, 100)] });
        fire("touchmove", { changedTouches: [touch(1, 0, 100), touch(2, 300, 100)] });
        expect(cam.radius).toBeCloseTo(10 / 3);
        fire("touchmove", { changedTouches: [touch(1, -10000, 100), touch(2, 10000, 100)] });
        expect(cam.radius).toBe(2);
        fire("touchmove", { changedTouches: [touch(1, 149, 100), touch(2, 151, 100)] });
        expect(cam.radius).toBe(20);
        fire("touchmove", { changedTouches: [touch(1, 150, 100), touch(2, 150.0001, 100)] });
        expect(cam.radius).toBe(20);
        fire("touchend", { changedTouches: [touch(1, 0, 0), touch(2, 0, 0)] });
    });

    it("still orbits on drag", () => {
        const cam = makeCamera(10);
        const { canvas, fire } = fakeCanvas();
        const { scene, frame } = fakeScene();
        attachLimitedOrbit(cam, canvas, scene, 2, 20);
        const alpha = cam.alpha;
        fire("pointerdown", { pointerId: 1, button: 0, pointerType: "mouse", clientX: 0, clientY: 0 });
        fire("pointermove", { pointerId: 1, clientX: 50, clientY: 0 });
        fire("pointerup", { pointerId: 1 });
        frame();
        expect(cam.alpha).not.toBe(alpha);
    });

    it("cleanup removes all listeners, the frame hook and the clamp, and restores prior limits", () => {
        const cam = makeCamera(10);
        const { canvas, fire, count } = fakeCanvas();
        const { scene, list, frame } = fakeScene();
        const other = () => {};
        list.push(other);

        const detach = attachLimitedOrbit(cam, canvas, scene, 2, 20);
        expect(count()).toBeGreaterThan(0);
        expect(list.length).toBe(2);

        detach();
        detach(); // idempotent
        expect(count()).toBe(0);
        expect(list).toEqual([other]);
        expect(cam.lowerRadiusLimit).toBeUndefined();
        expect(cam.upperRadiusLimit).toBeUndefined();
        expect((cam as any)._clampToLimits).toBeUndefined();

        fire("wheel", { deltaY: 100000 });
        frame();
        cam.radius = 500;
        expect(cam.radius).toBe(500);
    });

    it("keeps and restores limits that were set before", () => {
        const cam = makeCamera(10);
        setCameraLimits(cam, { lowerBetaLimit: 0.5, upperBetaLimit: 1.2, upperRadiusLimit: 50 });
        const { canvas } = fakeCanvas();
        const detach = attachLimitedOrbit(cam, canvas, fakeScene().scene, 2, 20);
        cam.beta = 3;
        expect(cam.beta).toBe(1.2); // earlier beta limit still enforced while attached
        detach();
        expect(cam.upperRadiusLimit).toBe(50);
        expect(cam.lowerRadiusLimit).toBeUndefined();
        cam.radius = 100;
        expect(cam.radius).toBe(50); // earlier clamp still active
        cam.beta = 0.1;
        expect(cam.beta).toBe(0.5);
    });

    it("rejects an invalid range", () => {
        const { canvas } = fakeCanvas();
        expect(() => attachLimitedOrbit(makeCamera(10), canvas, fakeScene().scene, 5, 1)).toThrow(RangeError);
        expect(() => attachLimitedOrbit(makeCamera(10), canvas, fakeScene().scene, NaN, 1)).toThrow(RangeError);
    });
});
