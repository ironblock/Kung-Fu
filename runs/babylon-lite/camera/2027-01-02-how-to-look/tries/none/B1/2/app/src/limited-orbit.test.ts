import { describe, expect, it } from "vitest";
import { createArcRotateCamera } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { attachLimitedOrbit } from "./limited-orbit";

type Listener = (e: any) => void;

/** Minimal canvas stand-in that records listeners so tests can count them. */
class FakeCanvas {
    listeners = new Map<string, Set<Listener>>();
    addEventListener(type: string, fn: Listener) {
        if (!this.listeners.has(type)) this.listeners.set(type, new Set());
        this.listeners.get(type)!.add(fn);
    }
    removeEventListener(type: string, fn: Listener) {
        this.listeners.get(type)?.delete(fn);
    }
    setPointerCapture() {}
    releasePointerCapture() {}
    dispatch(type: string, event: any) {
        for (const fn of [...(this.listeners.get(type) ?? [])]) fn(event);
    }
    count() {
        let n = 0;
        for (const s of this.listeners.values()) n += s.size;
        return n;
    }
}

function makeScene() {
    const beforeRender: Array<() => void> = [];
    const scene = { _beforeRender: beforeRender } as unknown as SceneContext;
    const frame = () => {
        for (const fn of [...beforeRender]) fn();
    };
    return { scene, frame, beforeRender };
}

function wheel(canvas: FakeCanvas, deltaY: number) {
    canvas.dispatch("wheel", { deltaY, preventDefault() {} });
}

function touch(canvas: FakeCanvas, type: "touchstart" | "touchmove" | "touchend", id: number, x: number, y: number) {
    canvas.dispatch(type, {
        changedTouches: [{ identifier: id, clientX: x, clientY: y }],
        preventDefault() {},
    });
}

function makeCamera(radius: number): ArcRotateCamera {
    return createArcRotateCamera(0.3, Math.PI / 2.5, radius, { x: 0, y: 0, z: 0 });
}

/** Deterministic PRNG so failures are reproducible. */
function rng(seed: number) {
    let s = seed >>> 0;
    return () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 0x100000000;
    };
}

describe("attachLimitedOrbit", () => {
    it("moves a camera that starts too far out inside the range immediately", () => {
        const camera = makeCamera(100);
        const { scene } = makeScene();
        const canvas = new FakeCanvas();
        const detach = attachLimitedOrbit(camera, canvas as unknown as HTMLCanvasElement, scene, 2, 20);
        expect(camera.radius).toBe(20);
        detach();
    });

    it("moves a camera that starts too close inside the range immediately", () => {
        const camera = makeCamera(0.5);
        const { scene } = makeScene();
        const canvas = new FakeCanvas();
        const detach = attachLimitedOrbit(camera, canvas as unknown as HTMLCanvasElement, scene, 2, 20);
        expect(camera.radius).toBe(2);
        detach();
    });

    it("keeps radius in range on every frame under heavy wheel zooming", () => {
        const camera = makeCamera(8);
        const { scene, frame } = makeScene();
        const canvas = new FakeCanvas();
        const detach = attachLimitedOrbit(camera, canvas as unknown as HTMLCanvasElement, scene, 2, 20);
        const rand = rng(1);
        for (let i = 0; i < 5000; i++) {
            // Mostly big flicks in either direction, with some small ones.
            const big = rand() < 0.5 ? -1 : 1;
            const deltaY = big * (rand() < 0.7 ? 2000 * rand() : 50 * rand());
            wheel(canvas, deltaY);
            for (let f = 0; f < 3; f++) {
                frame();
                expect(camera.radius).toBeGreaterThanOrEqual(2);
                expect(camera.radius).toBeLessThanOrEqual(20);
            }
        }
        // A long hard zoom-out should pin to the max and stay there.
        for (let i = 0; i < 200; i++) wheel(canvas, 5000);
        frame();
        expect(camera.radius).toBe(20);
        detach();
    });

    it("keeps radius in range on every frame under pinch zooming", () => {
        const camera = makeCamera(8);
        const { scene, frame } = makeScene();
        const canvas = new FakeCanvas();
        const detach = attachLimitedOrbit(camera, canvas as unknown as HTMLCanvasElement, scene, 2, 20);

        // Two fingers start 100px apart.
        touch(canvas, "touchstart", 1, 100, 300);
        touch(canvas, "touchstart", 2, 200, 300);
        const rand = rng(7);
        for (let i = 0; i < 2000; i++) {
            // Spread far apart (zoom out hard) or pinch nearly together (zoom in hard).
            const gap = rand() < 0.5 ? 1 + rand() * 2 : 100 + rand() * 5000;
            touch(canvas, "touchmove", 2, 100 + gap, 300);
            expect(camera.radius).toBeGreaterThanOrEqual(2);
            expect(camera.radius).toBeLessThanOrEqual(20);
            frame();
            expect(camera.radius).toBeGreaterThanOrEqual(2);
            expect(camera.radius).toBeLessThanOrEqual(20);
        }
        touch(canvas, "touchend", 2, 0, 0);
        touch(canvas, "touchend", 1, 0, 0);
        detach();
    });

    it("cleanup removes canvas listeners and the per-frame hook, and is idempotent", () => {
        const camera = makeCamera(8);
        const { scene, beforeRender } = makeScene();
        const canvas = new FakeCanvas();
        const before = canvas.count();
        const detach = attachLimitedOrbit(camera, canvas as unknown as HTMLCanvasElement, scene, 2, 20);
        expect(canvas.count()).toBeGreaterThan(before);
        expect(beforeRender.length).toBe(1);

        detach();
        detach();
        expect(canvas.count()).toBe(before);
        expect(beforeRender.length).toBe(0);

        // After cleanup, wheel input no longer affects the camera and limits are gone.
        const radiusAfter = camera.radius;
        wheel(canvas, -5000);
        for (let i = 0; i < 10; i++) for (const fn of [...beforeRender]) fn();
        expect(camera.radius).toBe(radiusAfter);
        expect(camera.lowerRadiusLimit).toBeUndefined();
        expect(camera.upperRadiusLimit).toBeUndefined();
        camera.radius = 100;
        expect(camera.radius).toBe(100);
    });

    it("restores radius limits that were set before attaching", () => {
        const camera = makeCamera(8);
        camera.lowerRadiusLimit = 1;
        camera.upperRadiusLimit = 50;
        const { scene } = makeScene();
        const canvas = new FakeCanvas();
        const detach = attachLimitedOrbit(camera, canvas as unknown as HTMLCanvasElement, scene, 2, 20);
        detach();
        expect(camera.lowerRadiusLimit).toBe(1);
        expect(camera.upperRadiusLimit).toBe(50);
    });

    it("rejects an invalid range", () => {
        const camera = makeCamera(8);
        const { scene } = makeScene();
        const canvas = new FakeCanvas() as unknown as HTMLCanvasElement;
        expect(() => attachLimitedOrbit(camera, canvas, scene, 20, 2)).toThrow(RangeError);
        expect(() => attachLimitedOrbit(camera, canvas, scene, 0, 2)).toThrow(RangeError);
        expect(() => attachLimitedOrbit(camera, canvas, scene, 2, NaN)).toThrow(RangeError);
    });
});
