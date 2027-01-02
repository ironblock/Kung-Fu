import { describe, expect, it } from "vitest";
import { createArcRotateCamera } from "@babylonjs/lite";
import type { SceneContext } from "@babylonjs/lite";
import { attachLimitedOrbit } from "./limited-orbit.ts";

type Handler = (e: any) => void;

class FakeCanvas {
    listeners = new Map<string, Set<Handler>>();
    addEventListener(type: string, fn: Handler) {
        if (!this.listeners.has(type)) this.listeners.set(type, new Set());
        this.listeners.get(type)!.add(fn);
    }
    removeEventListener(type: string, fn: Handler) {
        this.listeners.get(type)?.delete(fn);
    }
    setPointerCapture() {}
    releasePointerCapture() {}
    count() {
        let n = 0;
        for (const set of this.listeners.values()) n += set.size;
        return n;
    }
    dispatch(type: string, e: any) {
        e.preventDefault ??= () => {};
        for (const fn of [...(this.listeners.get(type) ?? [])]) fn(e);
    }
}

function makeScene() {
    const beforeRender: Array<() => void> = [];
    return { scene: { _beforeRender: beforeRender } as unknown as SceneContext, beforeRender };
}

const touch = (id: number, x: number, y: number) => ({ identifier: id, clientX: x, clientY: y });

describe("attachLimitedOrbit", () => {
    it("moves a camera that starts outside the range inside it immediately", () => {
        const camera = createArcRotateCamera(0, Math.PI / 2, 100, { x: 0, y: 0, z: 0 });
        const { scene } = makeScene();
        attachLimitedOrbit(camera, new FakeCanvas() as unknown as HTMLCanvasElement, scene, 2, 10);
        expect(camera.radius).toBe(10);
    });

    it("keeps the radius inside the range under repeated wheel input and inertia frames", () => {
        const camera = createArcRotateCamera(0, Math.PI / 2, 5, { x: 0, y: 0, z: 0 });
        const { scene, beforeRender } = makeScene();
        const canvas = new FakeCanvas();
        attachLimitedOrbit(camera, canvas as unknown as HTMLCanvasElement, scene, 2, 10);

        const seen: number[] = [];
        const frame = () => {
            for (const hook of [...beforeRender]) hook();
            seen.push(camera.radius);
        };

        // Hard zoom out, then hard zoom in, with a frame after each wheel event.
        for (const deltaY of [5000, 5000, 5000, -50000, -50000, 1e6, -1e6]) {
            canvas.dispatch("wheel", { deltaY, preventDefault() {} });
            frame();
            frame();
        }
        for (const r of seen) {
            expect(r).toBeGreaterThanOrEqual(2);
            expect(r).toBeLessThanOrEqual(10);
        }
        expect(Math.max(...seen)).toBe(10);
        expect(Math.min(...seen)).toBe(2);
    });

    it("keeps the radius inside the range during pinch zoom", () => {
        const camera = createArcRotateCamera(0, Math.PI / 2, 5, { x: 0, y: 0, z: 0 });
        const { scene } = makeScene();
        const canvas = new FakeCanvas();
        attachLimitedOrbit(camera, canvas as unknown as HTMLCanvasElement, scene, 2, 10);

        canvas.dispatch("touchstart", { changedTouches: [touch(1, 0, 0), touch(2, 100, 0)] });
        // Fingers spread 100x: the requested radius would be 0.05, far below the minimum.
        canvas.dispatch("touchmove", { changedTouches: [touch(2, 10000, 0)] });
        expect(camera.radius).toBe(2);
        // Fingers close to 1/100: the requested radius would be 500, far above the maximum.
        canvas.dispatch("touchmove", { changedTouches: [touch(2, 1, 0)] });
        expect(camera.radius).toBe(10);
    });

    it("cleanup removes listeners and the per-frame hook, and restores the camera's limits", () => {
        const camera = createArcRotateCamera(0, Math.PI / 2, 5, { x: 0, y: 0, z: 0 });
        const { scene, beforeRender } = makeScene();
        const canvas = new FakeCanvas();
        const detach = attachLimitedOrbit(camera, canvas as unknown as HTMLCanvasElement, scene, 2, 10);

        expect(canvas.count()).toBeGreaterThan(0);
        expect(beforeRender.length).toBe(1);

        detach();
        detach(); // second call is a no-op

        expect(canvas.count()).toBe(0);
        expect(beforeRender.length).toBe(0);
        expect(camera.lowerRadiusLimit).toBeUndefined();
        expect(camera.upperRadiusLimit).toBeUndefined();
        camera.radius = 50;
        expect(camera.radius).toBe(50);
    });

    it("rejects an invalid range", () => {
        const camera = createArcRotateCamera(0, Math.PI / 2, 5, { x: 0, y: 0, z: 0 });
        const { scene } = makeScene();
        const canvas = new FakeCanvas() as unknown as HTMLCanvasElement;
        expect(() => attachLimitedOrbit(camera, canvas, scene, 10, 2)).toThrow(RangeError);
        expect(() => attachLimitedOrbit(camera, canvas, scene, 0, 2)).toThrow(RangeError);
        expect(() => attachLimitedOrbit(camera, canvas, scene, 1, Number.NaN)).toThrow(RangeError);
    });
});
