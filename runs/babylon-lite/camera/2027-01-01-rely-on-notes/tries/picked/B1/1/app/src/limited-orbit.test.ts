import { describe, expect, it } from "vitest";
import { createArcRotateCamera } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { attachLimitedOrbit } from "./limited-orbit";

type Handler = (e: any) => void;

function makeCanvas() {
    const listeners = new Map<string, Array<{ h: Handler; opts?: unknown }>>();
    const canvas = {
        addEventListener(type: string, h: Handler, opts?: unknown) {
            const list = listeners.get(type) ?? [];
            list.push({ h, opts });
            listeners.set(type, list);
        },
        removeEventListener(type: string, h: Handler) {
            const list = listeners.get(type);
            if (!list) return;
            const i = list.findIndex((l) => l.h === h);
            if (i >= 0) list.splice(i, 1);
        },
        setPointerCapture() {},
        releasePointerCapture() {},
        dispatch(type: string, e: any) {
            for (const { h } of [...(listeners.get(type) ?? [])]) h({ preventDefault() {}, ...e });
        },
        count() {
            let n = 0;
            for (const list of listeners.values()) n += list.length;
            return n;
        },
    };
    return canvas;
}

function makeScene() {
    const beforeRender: Array<() => void> = [];
    const scene = { _beforeRender: beforeRender } as unknown as SceneContext;
    const frame = () => {
        for (const f of [...beforeRender]) f();
    };
    return { scene, beforeRender, frame };
}

function makeCamera(radius: number): ArcRotateCamera {
    return createArcRotateCamera(0.5, 1.1, radius, { x: 0, y: 0, z: 0 });
}

const MIN = 2;
const MAX = 10;

describe("attachLimitedOrbit", () => {
    it("brings a camera that starts outside the range inside on call", () => {
        const cam = makeCamera(50);
        const { scene } = makeScene();
        attachLimitedOrbit(cam, makeCanvas() as unknown as HTMLCanvasElement, scene, MIN, MAX);
        expect(cam.radius).toBe(MAX);

        const cam2 = makeCamera(0.1);
        attachLimitedOrbit(cam2, makeCanvas() as unknown as HTMLCanvasElement, makeScene().scene, MIN, MAX);
        expect(cam2.radius).toBe(MIN);
    });

    it("keeps the radius in range through wheel zoom and inertia frames in both directions", () => {
        const cam = makeCamera(5);
        const canvas = makeCanvas();
        const { scene, frame } = makeScene();
        attachLimitedOrbit(cam, canvas as unknown as HTMLCanvasElement, scene, MIN, MAX);

        const seen: number[] = [];
        for (let i = 0; i < 200; i++) {
            canvas.dispatch("wheel", { deltaY: i % 2 === 0 ? -5000 : 5000 });
            for (let f = 0; f < 3; f++) {
                frame();
                seen.push(cam.radius);
            }
        }
        for (let i = 0; i < 50; i++) {
            canvas.dispatch("wheel", { deltaY: -1e6 });
            frame();
            seen.push(cam.radius);
        }
        for (const r of seen) {
            expect(r).toBeGreaterThanOrEqual(MIN);
            expect(r).toBeLessThanOrEqual(MAX);
        }
        expect(cam.radius).toBe(MIN);
    });

    it("zooming still works: wheel moves the radius in range", () => {
        const cam = makeCamera(5);
        const canvas = makeCanvas();
        const { scene, frame } = makeScene();
        attachLimitedOrbit(cam, canvas as unknown as HTMLCanvasElement, scene, MIN, MAX);
        canvas.dispatch("wheel", { deltaY: 300 });
        frame();
        expect(cam.radius).toBeGreaterThan(5);
        expect(cam.radius).toBeLessThan(MAX);
    });

    it("keeps the radius in range during a pinch", () => {
        const cam = makeCamera(5);
        const canvas = makeCanvas();
        const { scene, frame } = makeScene();
        attachLimitedOrbit(cam, canvas as unknown as HTMLCanvasElement, scene, MIN, MAX);

        const touch = (id: number, x: number, y: number) => ({ identifier: id, clientX: x, clientY: y });
        canvas.dispatch("touchstart", { changedTouches: [touch(1, 0, 0)] });
        canvas.dispatch("touchstart", { changedTouches: [touch(2, 100, 0)] });
        // Spread fingers far apart: radius should go down to MIN, never below.
        for (const d of [1000, 1, 10000, 0.5, 200]) {
            canvas.dispatch("touchmove", { changedTouches: [touch(2, d, 0)] });
            frame();
            expect(cam.radius).toBeGreaterThanOrEqual(MIN);
            expect(cam.radius).toBeLessThanOrEqual(MAX);
        }
        canvas.dispatch("touchmove", { changedTouches: [touch(2, 1, 0)] });
        expect(cam.radius).toBeLessThanOrEqual(MAX);
        expect(cam.radius).toBeGreaterThanOrEqual(MIN);
        canvas.dispatch("touchmove", { changedTouches: [touch(2, 1e6, 0)] });
        expect(cam.radius).toBe(MIN);
    });

    it("orbit drag still changes alpha and beta", () => {
        const cam = makeCamera(5);
        const canvas = makeCanvas();
        const { scene, frame } = makeScene();
        attachLimitedOrbit(cam, canvas as unknown as HTMLCanvasElement, scene, MIN, MAX);
        const a0 = cam.alpha;
        canvas.dispatch("pointerdown", { pointerId: 1, button: 0, pointerType: "mouse", clientX: 0, clientY: 0 });
        canvas.dispatch("pointermove", { pointerId: 1, clientX: 100, clientY: 20 });
        canvas.dispatch("pointerup", { pointerId: 1 });
        frame();
        expect(cam.alpha).not.toBe(a0);
    });

    it("cleanup removes listeners and the per-frame hook, and restores the limit fields", () => {
        const cam = makeCamera(5);
        const canvas = makeCanvas();
        const { scene, beforeRender, frame } = makeScene();
        const before = canvas.count();
        const detach = attachLimitedOrbit(cam, canvas as unknown as HTMLCanvasElement, scene, MIN, MAX);
        expect(canvas.count()).toBeGreaterThan(before);
        expect(beforeRender.length).toBe(1);

        detach();
        detach(); // idempotent
        expect(canvas.count()).toBe(before);
        expect(beforeRender.length).toBe(0);
        expect(cam.lowerRadiusLimit).toBeUndefined();
        expect(cam.upperRadiusLimit).toBeUndefined();

        // After cleanup nothing clamps and nothing listens.
        cam.radius = 100;
        expect(cam.radius).toBe(100);
        canvas.dispatch("wheel", { deltaY: -1e6 }); // no listener left, so nothing happens
        frame();
        expect(cam.radius).toBe(100);
    });

    it("rejects an invalid range", () => {
        const cam = makeCamera(5);
        const canvas = makeCanvas() as unknown as HTMLCanvasElement;
        const { scene } = makeScene();
        expect(() => attachLimitedOrbit(cam, canvas, scene, 10, 2)).toThrow(RangeError);
        expect(() => attachLimitedOrbit(cam, canvas, scene, 0, 2)).toThrow(RangeError);
        expect(() => attachLimitedOrbit(cam, canvas, scene, 1, Number.NaN)).toThrow(RangeError);
    });
});
