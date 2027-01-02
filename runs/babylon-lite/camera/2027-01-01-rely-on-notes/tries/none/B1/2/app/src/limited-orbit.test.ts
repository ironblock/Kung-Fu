import { describe, expect, it } from "vitest";
import { createArcRotateCamera } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { attachLimitedOrbit } from "./limited-orbit";

type Handler = (e: unknown) => void;

function fakeCanvas() {
    const handlers = new Map<string, Set<Handler>>();
    const canvas = {
        addEventListener(type: string, h: Handler) {
            if (!handlers.has(type)) handlers.set(type, new Set());
            handlers.get(type)!.add(h);
        },
        removeEventListener(type: string, h: Handler) {
            handlers.get(type)?.delete(h);
        },
        setPointerCapture() {},
        releasePointerCapture() {},
        dispatch(type: string, e: unknown) {
            for (const h of [...(handlers.get(type) ?? [])]) h(e);
        },
        liveListenerCount() {
            let n = 0;
            for (const set of handlers.values()) n += set.size;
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

const wheel = (deltaY: number) => ({ deltaY, preventDefault() {} });
const touches = (list: Array<{ id: number; x: number; y: number }>) => ({
    changedTouches: list.map((t) => ({ identifier: t.id, clientX: t.x, clientY: t.y })),
    preventDefault() {},
});

function setup(radius: number, min = 2, max = 10) {
    const camera: ArcRotateCamera = createArcRotateCamera(0, Math.PI / 3, radius, { x: 0, y: 0, z: 0 });
    const canvas = fakeCanvas();
    const { scene, frame, hooks } = fakeScene();
    const detach = attachLimitedOrbit(camera, canvas as unknown as HTMLCanvasElement, scene, min, max);
    return { camera, canvas, frame, hooks, detach, min, max };
}

describe("attachLimitedOrbit", () => {
    it("moves a camera that starts too far out or too close in, as soon as it is called", () => {
        const far = setup(50);
        expect(far.camera.radius).toBe(10);
        far.detach();

        const near = setup(0.5);
        expect(near.camera.radius).toBe(2);
        near.detach();
    });

    it("keeps the radius in range on every frame while wheel zooming hard in and out", () => {
        const { camera, canvas, frame, min, max, detach } = setup(5);
        for (let i = 0; i < 300; i++) {
            canvas.dispatch("wheel", wheel(i % 7 < 4 ? -2000 : 2000));
            frame();
            expect(camera.radius).toBeGreaterThanOrEqual(min);
            expect(camera.radius).toBeLessThanOrEqual(max);
        }
        detach();
    });

    it("keeps zooming working: zooming in from the max and out from the min both move the radius", () => {
        const { camera, canvas, frame, min, max, detach } = setup(5);
        for (let i = 0; i < 60; i++) {
            canvas.dispatch("wheel", wheel(1000));
            frame();
        }
        expect(camera.radius).toBe(min);

        canvas.dispatch("wheel", wheel(-1000));
        frame();
        expect(camera.radius).toBeGreaterThan(min);

        for (let i = 0; i < 60; i++) {
            canvas.dispatch("wheel", wheel(-1000));
            frame();
        }
        expect(camera.radius).toBe(max);

        canvas.dispatch("wheel", wheel(1000));
        frame();
        expect(camera.radius).toBeLessThan(max);
        detach();
    });

    it("keeps the radius in range for a pinch that spreads far apart and pinches far together", () => {
        const { camera, canvas, frame, min, max, detach } = setup(5);
        canvas.dispatch("touchstart", touches([{ id: 1, x: 0, y: 0 }, { id: 2, x: 100, y: 0 }]));
        const steps = [1000, 1, 5000, 2, 100, 0.5];
        for (const x of steps) {
            canvas.dispatch("touchmove", touches([{ id: 2, x: 100 + x, y: 0 }]));
            frame();
            expect(camera.radius).toBeGreaterThanOrEqual(min);
            expect(camera.radius).toBeLessThanOrEqual(max);
        }
        canvas.dispatch("touchend", touches([{ id: 1, x: 0, y: 0 }, { id: 2, x: 100, y: 0 }]));
        detach();
    });

    it("removes every canvas listener and per-frame hook on cleanup, and is idempotent", () => {
        const { camera, canvas, frame, hooks, detach } = setup(5);
        expect(canvas.liveListenerCount()).toBeGreaterThan(0);
        expect(hooks.length).toBe(1);

        detach();
        detach();
        expect(canvas.liveListenerCount()).toBe(0);
        expect(hooks.length).toBe(0);

        const before = camera.radius;
        canvas.dispatch("wheel", wheel(-1000));
        frame();
        expect(camera.radius).toBe(before);
    });
});
