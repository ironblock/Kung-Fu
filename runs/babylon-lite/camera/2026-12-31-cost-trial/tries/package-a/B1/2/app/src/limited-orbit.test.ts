import { describe, expect, it } from "vitest";
import { createArcRotateCamera } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { attachLimitedOrbit } from "./limited-orbit";

type Handler = (e: any) => void;

function fakeCanvas() {
    const listeners = new Map<string, Set<Handler>>();
    const canvas = {
        addEventListener(type: string, fn: Handler) {
            if (!listeners.has(type)) listeners.set(type, new Set());
            listeners.get(type)!.add(fn);
        },
        removeEventListener(type: string, fn: Handler) {
            listeners.get(type)?.delete(fn);
        },
        setPointerCapture() {},
        releasePointerCapture() {},
        dispatch(type: string, e: any) {
            for (const fn of [...(listeners.get(type) ?? [])]) fn({ preventDefault() {}, ...e });
        },
        count() {
            let n = 0;
            for (const s of listeners.values()) n += s.size;
            return n;
        },
    };
    return canvas;
}

function fakeScene() {
    const scene = { _beforeRender: [] as Array<() => void> };
    const frame = () => {
        for (const fn of [...scene._beforeRender]) fn();
    };
    return { scene: scene as unknown as SceneContext, frame, hooks: scene._beforeRender };
}

function setup(radius: number, min: number, max: number) {
    const camera: ArcRotateCamera = createArcRotateCamera(0, Math.PI / 2, radius, { x: 0, y: 0, z: 0 });
    const canvas = fakeCanvas();
    const { scene, frame, hooks } = fakeScene();
    const detach = attachLimitedOrbit(camera, canvas as unknown as HTMLCanvasElement, scene, min, max);
    return { camera, canvas, scene, frame, hooks, detach };
}

describe("attachLimitedOrbit", () => {
    it("pulls a camera that starts outside the range inside immediately", () => {
        const far = setup(50, 2, 20);
        expect(far.camera.radius).toBe(20);
        far.detach();

        const near = setup(0.5, 2, 20);
        expect(near.camera.radius).toBe(2);
        near.detach();
    });

    it("keeps the radius in range under extreme wheel input and inertia", () => {
        const { camera, canvas, frame, detach } = setup(10, 2, 20);

        for (let i = 0; i < 200; i++) {
            canvas.dispatch("wheel", { deltaY: 5000 }); // zoom out hard
            frame();
            expect(camera.radius).toBeGreaterThanOrEqual(2);
            expect(camera.radius).toBeLessThanOrEqual(20);
        }
        expect(camera.radius).toBe(20);

        for (let i = 0; i < 200; i++) {
            canvas.dispatch("wheel", { deltaY: -5000 }); // zoom in hard
            frame();
            expect(camera.radius).toBeGreaterThanOrEqual(2);
            expect(camera.radius).toBeLessThanOrEqual(20);
        }
        expect(camera.radius).toBe(2);

        // Inertia must not keep pushing once the wall is hit.
        for (let i = 0; i < 100; i++) frame();
        expect(camera.radius).toBe(2);

        detach();
    });

    it("keeps the radius in range under pinch", () => {
        const { camera, canvas, detach } = setup(10, 2, 20);
        const t = (id: number, x: number, y: number) => ({ identifier: id, clientX: x, clientY: y });

        canvas.dispatch("touchstart", { changedTouches: [t(1, 100, 100), t(2, 110, 100)] });
        // Spread fingers far apart: zoom in, should clamp at the minimum.
        canvas.dispatch("touchmove", { changedTouches: [t(1, 0, 100), t(2, 1000, 100)] });
        expect(camera.radius).toBe(2);
        // Pinch together: zoom out, should clamp at the maximum.
        canvas.dispatch("touchmove", { changedTouches: [t(1, 199, 100), t(2, 200, 100)] });
        expect(camera.radius).toBe(20);
        canvas.dispatch("touchend", { changedTouches: [t(1, 199, 100), t(2, 200, 100)] });

        detach();
    });

    it("removes listeners and the per-frame hook on cleanup, and is idempotent", () => {
        const { camera, canvas, frame, hooks, detach } = setup(10, 2, 20);
        expect(canvas.count()).toBeGreaterThan(0);
        expect(hooks.length).toBe(1);

        detach();
        detach();

        expect(canvas.count()).toBe(0);
        expect(hooks.length).toBe(0);
        expect(camera.lowerRadiusLimit).toBeUndefined();
        expect(camera.upperRadiusLimit).toBeUndefined();
        expect((camera as any)._clampToLimits).toBeUndefined();

        const before = camera.radius;
        canvas.dispatch("wheel", { deltaY: 5000 });
        frame();
        expect(camera.radius).toBe(before);
    });

    it("rejects an invalid range", () => {
        const camera = createArcRotateCamera(0, Math.PI / 2, 10, { x: 0, y: 0, z: 0 });
        const { scene } = fakeScene();
        const canvas = fakeCanvas() as unknown as HTMLCanvasElement;
        expect(() => attachLimitedOrbit(camera, canvas, scene, 5, 2)).toThrow(RangeError);
        expect(() => attachLimitedOrbit(camera, canvas, scene, 0, 2)).toThrow(RangeError);
        expect(() => attachLimitedOrbit(camera, canvas, scene, NaN, 2)).toThrow(RangeError);
    });
});
