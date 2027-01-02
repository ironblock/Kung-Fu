import { describe, expect, it } from "vitest";
import { createArcRotateCamera } from "@babylonjs/lite";
import type { SceneContext } from "@babylonjs/lite";
import { attachLimitedOrbit } from "./limited-orbit";

type Listener = (ev: any) => void;

function fakeCanvas() {
    const listeners = new Map<string, Set<Listener>>();
    let added = 0;
    let removed = 0;
    return {
        clientWidth: 800,
        clientHeight: 600,
        width: 800,
        height: 600,
        style: {},
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600, right: 800, bottom: 600 }),
        setPointerCapture() {},
        releasePointerCapture() {},
        hasPointerCapture: () => false,
        focus() {},
        addEventListener(type: string, fn: Listener) {
            if (!listeners.has(type)) listeners.set(type, new Set());
            if (!listeners.get(type)!.has(fn)) added++;
            listeners.get(type)!.add(fn);
        },
        removeEventListener(type: string, fn: Listener) {
            if (listeners.get(type)?.delete(fn)) removed++;
        },
        dispatch(type: string, ev: any) {
            for (const fn of [...(listeners.get(type) ?? [])]) {
                fn({ preventDefault() {}, stopPropagation() {}, ...ev });
            }
        },
        liveCount: () => [...listeners.values()].reduce((n, s) => n + s.size, 0),
        added: () => added,
        removed: () => removed,
    };
}

function fakeScene() {
    const hooks: Array<() => void> = [];
    const scene = {
        _beforeRender: hooks,
        addBeforeRender(fn: () => void) { hooks.push(fn); },
        removeBeforeRender(fn: () => void) {
            const i = hooks.indexOf(fn);
            if (i >= 0) hooks.splice(i, 1);
        },
    } as unknown as SceneContext;
    return { scene, hooks };
}

const target = { x: 0, y: 0, z: 0 } as any;

describe("attachLimitedOrbit", () => {
    it("brings a camera that starts outside the range inside immediately", () => {
        const { scene } = fakeScene();
        const far = createArcRotateCamera(0, 1, 50, target);
        const d1 = attachLimitedOrbit(far, fakeCanvas() as any, scene, 2, 10);
        expect(far.radius).toBe(10);
        d1();

        const near = createArcRotateCamera(0, 1, 0.5, target);
        const d2 = attachLimitedOrbit(near, fakeCanvas() as any, scene, 2, 10);
        expect(near.radius).toBe(2);
        d2();
    });

    it("keeps the radius in range under wheel input in both directions", () => {
        const cam = createArcRotateCamera(0, 1, 5, target);
        const canvas = fakeCanvas();
        const { scene } = fakeScene();
        const dispose = attachLimitedOrbit(cam, canvas as any, scene, 2, 10);
        const wheel = { deltaX: 0, deltaZ: 0, deltaMode: 0, clientX: 400, clientY: 300 };
        for (let i = 0; i < 200; i++) {
            canvas.dispatch("wheel", { ...wheel, deltaY: -500 });
            expect(cam.radius).toBeGreaterThanOrEqual(2 - 1e-9);
            expect(cam.radius).toBeLessThanOrEqual(10 + 1e-9);
        }
        for (let i = 0; i < 200; i++) {
            canvas.dispatch("wheel", { ...wheel, deltaY: 500 });
            expect(cam.radius).toBeGreaterThanOrEqual(2 - 1e-9);
            expect(cam.radius).toBeLessThanOrEqual(10 + 1e-9);
        }
        dispose();
    });

    it("removes listeners and the per-frame hook on cleanup, and is idempotent", () => {
        const cam = createArcRotateCamera(0, 1, 5, target);
        const canvas = fakeCanvas();
        const { scene, hooks } = fakeScene();
        const dispose = attachLimitedOrbit(cam, canvas as any, scene, 2, 10);
        expect(canvas.liveCount()).toBeGreaterThan(0);
        expect(hooks.length).toBeGreaterThan(0);
        dispose();
        dispose();
        expect(canvas.liveCount()).toBe(0);
        expect(canvas.removed()).toBe(canvas.added());
        expect(hooks.length).toBe(0);
        expect(cam.lowerRadiusLimit).toBeUndefined();
        expect(cam.upperRadiusLimit).toBeUndefined();
    });

    it("rejects an invalid range", () => {
        const cam = createArcRotateCamera(0, 1, 5, target);
        const { scene } = fakeScene();
        expect(() => attachLimitedOrbit(cam, fakeCanvas() as any, scene, 10, 2)).toThrow(RangeError);
        expect(() => attachLimitedOrbit(cam, fakeCanvas() as any, scene, 0, 2)).toThrow(RangeError);
    });
});
