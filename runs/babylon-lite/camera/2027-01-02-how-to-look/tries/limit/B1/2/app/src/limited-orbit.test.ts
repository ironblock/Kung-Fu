import { describe, expect, it } from "vitest";
import { createArcRotateCamera, type ArcRotateCamera, type SceneContext } from "@babylonjs/lite";
import { attachLimitedOrbit } from "./limited-orbit";

type Listener = (e: any) => void;

/** Minimal canvas stand-in that records listener add/remove so cleanup can be checked. */
function makeCanvas() {
    const target = new EventTarget();
    // Active listeners, keyed by event type, so tests can check cleanup.
    const active = new Map<string, Set<Listener>>();
    const canvas = {
        setPointerCapture() {},
        releasePointerCapture() {},
        addEventListener(type: string, fn: Listener, opts?: unknown) {
            if (!active.has(type)) active.set(type, new Set());
            active.get(type)!.add(fn);
            target.addEventListener(type, fn as EventListener, opts as AddEventListenerOptions);
        },
        removeEventListener(type: string, fn: Listener, opts?: unknown) {
            active.get(type)?.delete(fn);
            target.removeEventListener(type, fn as EventListener, opts as EventListenerOptions);
        },
        dispatch(type: string, props: Record<string, unknown> = {}) {
            const ev = new Event(type, { cancelable: true }) as any;
            Object.assign(ev, props);
            target.dispatchEvent(ev);
            return ev as Event;
        },
        activeListenerCount() {
            let n = 0;
            for (const set of active.values()) n += set.size;
            return n;
        },
    };
    return canvas;
}

function makeScene() {
    const beforeRender: Array<() => void> = [];
    return { scene: { _beforeRender: beforeRender } as unknown as SceneContext, beforeRender };
}

/** Run one frame: the library's inertia hooks, then check the bound. */
function frame(beforeRender: Array<() => void>) {
    for (const fn of [...beforeRender]) fn();
}

describe("attachLimitedOrbit", () => {
    it("moves a camera that starts outside the range inside immediately", () => {
        const camera = createArcRotateCamera(0, Math.PI / 3, 50, { x: 0, y: 0, z: 0 });
        const { scene } = makeScene();
        const detach = attachLimitedOrbit(camera, makeCanvas() as unknown as HTMLCanvasElement, scene, 2, 10);
        expect(camera.radius).toBe(10);
        detach();

        const closer = createArcRotateCamera(0, Math.PI / 3, 0.1, { x: 0, y: 0, z: 0 });
        const detach2 = attachLimitedOrbit(closer, makeCanvas() as unknown as HTMLCanvasElement, scene, 2, 10);
        expect(closer.radius).toBe(2);
        detach2();
    });

    it("keeps the radius in range on every frame under heavy wheel zoom", () => {
        const camera: ArcRotateCamera = createArcRotateCamera(0, Math.PI / 3, 5, { x: 0, y: 0, z: 0 });
        const canvas = makeCanvas();
        const { scene, beforeRender } = makeScene();
        const detach = attachLimitedOrbit(camera, canvas as unknown as HTMLCanvasElement, scene, 2, 10);

        // Zoom in hard, then out hard, checking every frame.
        const steps = [-5000, -5000, -5000, 5000, 5000, 5000, 5000, -200, 200];
        for (const deltaY of steps) {
            for (let i = 0; i < 20; i++) {
                canvas.dispatch("wheel", { deltaY });
                frame(beforeRender);
                expect(camera.radius).toBeGreaterThanOrEqual(2);
                expect(camera.radius).toBeLessThanOrEqual(10);
            }
        }
        // Zooming still works: a zoom-out from the minimum reaches the maximum.
        for (let i = 0; i < 200; i++) {
            canvas.dispatch("wheel", { deltaY: 5000 });
            frame(beforeRender);
        }
        expect(camera.radius).toBeCloseTo(10, 9);
        detach();
    });

    it("keeps the radius in range under pinch zoom", () => {
        const camera = createArcRotateCamera(0, Math.PI / 3, 5, { x: 0, y: 0, z: 0 });
        const canvas = makeCanvas();
        const { scene, beforeRender } = makeScene();
        const detach = attachLimitedOrbit(camera, canvas as unknown as HTMLCanvasElement, scene, 2, 10);

        const touches = (d: number) => [
            { identifier: 1, clientX: 100, clientY: 100 },
            { identifier: 2, clientX: 100 + d, clientY: 100 },
        ];
        const dispatchTouches = (type: string, list: unknown[]) =>
            canvas.dispatch(type, { changedTouches: list });

        dispatchTouches("touchstart", touches(100));
        // Spread fingers far apart (zoom in hard), then pinch together (zoom out hard).
        for (const d of [1000, 2000, 5000, 20, 5, 1]) {
            dispatchTouches("touchmove", touches(d));
            frame(beforeRender);
            expect(camera.radius).toBeGreaterThanOrEqual(2);
            expect(camera.radius).toBeLessThanOrEqual(10);
        }
        detach();
    });

    it("removes listeners and the per-frame hook on detach, and restores radius limits", () => {
        const camera = createArcRotateCamera(0, Math.PI / 3, 5, { x: 0, y: 0, z: 0 });
        const canvas = makeCanvas();
        const { scene, beforeRender } = makeScene();
        const detach = attachLimitedOrbit(camera, canvas as unknown as HTMLCanvasElement, scene, 2, 10);
        expect(beforeRender.length).toBe(1);
        expect(canvas.activeListenerCount()).toBeGreaterThan(0);

        detach();
        detach(); // idempotent
        expect(beforeRender.length).toBe(0);
        expect(canvas.activeListenerCount()).toBe(0);
        expect(camera.lowerRadiusLimit).toBeUndefined();
        expect(camera.upperRadiusLimit).toBeUndefined();

        // After detach, wheel input no longer changes the camera.
        const before = camera.radius;
        canvas.dispatch("wheel", { deltaY: 5000 });
        frame(beforeRender);
        expect(camera.radius).toBe(before);
    });

    it("rejects invalid bounds", () => {
        const camera = createArcRotateCamera(0, Math.PI / 3, 5, { x: 0, y: 0, z: 0 });
        const canvas = makeCanvas() as unknown as HTMLCanvasElement;
        const { scene } = makeScene();
        expect(() => attachLimitedOrbit(camera, canvas, scene, 0, 10)).toThrow(RangeError);
        expect(() => attachLimitedOrbit(camera, canvas, scene, 10, 2)).toThrow(RangeError);
        expect(() => attachLimitedOrbit(camera, canvas, scene, NaN, 10)).toThrow(RangeError);
    });
});
