import { describe, expect, it } from "vitest";
import { createArcRotateCamera } from "@babylonjs/lite";
import type { SceneContext } from "@babylonjs/lite";
import { attachLimitedOrbit } from "./limited-orbit";

type Handler = (e: any) => void;

/** Minimal canvas stand-in that records listeners and can dispatch events. */
function fakeCanvas() {
    const listeners = new Map<string, Set<Handler>>();
    const canvas = {
        addEventListener(type: string, h: Handler) {
            let set = listeners.get(type);
            if (!set) listeners.set(type, (set = new Set()));
            set.add(h);
        },
        removeEventListener(type: string, h: Handler) {
            listeners.get(type)?.delete(h);
        },
        setPointerCapture() {},
        releasePointerCapture() {},
        dispatch(type: string, e: Record<string, unknown> = {}) {
            for (const h of [...(listeners.get(type) ?? [])]) {
                h({ preventDefault() {}, ...e });
            }
        },
        listenerCount() {
            let n = 0;
            for (const set of listeners.values()) n += set.size;
            return n;
        },
    };
    return canvas;
}

function fakeScene() {
    const beforeRender: (() => void)[] = [];
    const scene = { _beforeRender: beforeRender } as unknown as SceneContext;
    const frame = () => {
        for (const f of [...beforeRender]) f();
    };
    return { scene, beforeRender, frame };
}

function touch(id: number, x: number, y: number) {
    return { identifier: id, clientX: x, clientY: y };
}

describe("attachLimitedOrbit", () => {
    it("moves a camera that starts outside the range inside immediately", () => {
        const camera = createArcRotateCamera(0, Math.PI / 2, 50, { x: 0, y: 0, z: 0 });
        const canvas = fakeCanvas();
        const { scene } = fakeScene();
        const detach = attachLimitedOrbit(camera as any, canvas as any, scene, 2, 10);
        expect(camera.radius).toBe(10);
        detach();
    });

    it("keeps the radius in range under heavy wheel zooming, and zooming still works", () => {
        const camera = createArcRotateCamera(0, Math.PI / 2, 5, { x: 0, y: 0, z: 0 });
        const canvas = fakeCanvas();
        const { scene, frame } = fakeScene();
        const detach = attachLimitedOrbit(camera as any, canvas as any, scene, 2, 10);

        for (let i = 0; i < 50; i++) {
            canvas.dispatch("wheel", { deltaY: 500 }); // zoom out
            frame();
            expect(camera.radius).toBeGreaterThanOrEqual(2);
            expect(camera.radius).toBeLessThanOrEqual(10);
        }
        expect(camera.radius).toBe(10);

        canvas.dispatch("wheel", { deltaY: -200 }); // zoom in
        frame();
        expect(camera.radius).toBeLessThan(10);
        expect(camera.radius).toBeGreaterThanOrEqual(2);

        for (let i = 0; i < 50; i++) {
            canvas.dispatch("wheel", { deltaY: -500 });
            frame();
            expect(camera.radius).toBeGreaterThanOrEqual(2);
            expect(camera.radius).toBeLessThanOrEqual(10);
        }
        expect(camera.radius).toBe(2);
        detach();
    });

    it("keeps the radius in range under extreme pinch gestures", () => {
        const camera = createArcRotateCamera(0, Math.PI / 2, 5, { x: 0, y: 0, z: 0 });
        const canvas = fakeCanvas();
        const { scene, frame } = fakeScene();
        const detach = attachLimitedOrbit(camera as any, canvas as any, scene, 2, 10);

        canvas.dispatch("touchstart", { changedTouches: [touch(1, 100, 100), touch(2, 200, 100)] });
        // Spread the fingers far apart: radius would shrink toward zero.
        canvas.dispatch("touchmove", { changedTouches: [touch(2, 1100, 100)] });
        frame();
        expect(camera.radius).toBe(2);
        // Pinch the fingers nearly together: radius would blow up.
        canvas.dispatch("touchmove", { changedTouches: [touch(2, 101, 100)] });
        frame();
        expect(camera.radius).toBe(10);
        canvas.dispatch("touchend", { changedTouches: [touch(1, 100, 100), touch(2, 101, 100)] });
        detach();
    });

    it("removes every canvas listener and per-frame hook, and stops clamping, on cleanup", () => {
        const camera = createArcRotateCamera(0, Math.PI / 2, 5, { x: 0, y: 0, z: 0 });
        const canvas = fakeCanvas();
        const { scene, beforeRender } = fakeScene();
        const before = canvas.listenerCount();
        const detach = attachLimitedOrbit(camera as any, canvas as any, scene, 2, 10);
        expect(canvas.listenerCount()).toBeGreaterThan(before);
        expect(beforeRender.length).toBe(1);

        detach();
        detach(); // idempotent
        expect(canvas.listenerCount()).toBe(before);
        expect(beforeRender.length).toBe(0);

        camera.radius = 50; // no longer clamped
        expect(camera.radius).toBe(50);
    });
});
