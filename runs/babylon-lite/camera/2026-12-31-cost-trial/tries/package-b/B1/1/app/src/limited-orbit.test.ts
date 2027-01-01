import { describe, expect, it } from "vitest";
import { createArcRotateCamera } from "@babylonjs/lite";
import type { SceneContext } from "@babylonjs/lite";
import { attachLimitedOrbit } from "./limited-orbit";

/** Minimal canvas stand-in: an EventTarget with the pointer-capture methods the controls call. */
class FakeCanvas extends EventTarget {
    setPointerCapture(): void {}
    releasePointerCapture(): void {}
}

function makeScene() {
    const beforeRender: Array<() => void> = [];
    const scene = { _beforeRender: beforeRender } as unknown as SceneContext;
    const frame = () => {
        for (const fn of [...beforeRender]) fn();
    };
    return { scene, beforeRender, frame };
}

function wheel(canvas: FakeCanvas, deltaY: number): void {
    const e = new Event("wheel", { cancelable: true }) as Event & { deltaY: number };
    e.deltaY = deltaY;
    canvas.dispatchEvent(e);
}

function touchEvent(type: string, touches: Array<{ identifier: number; clientX: number; clientY: number }>): Event {
    const e = new Event(type, { cancelable: true }) as Event & { changedTouches: typeof touches };
    e.changedTouches = touches;
    return e;
}

describe("attachLimitedOrbit", () => {
    it("keeps the radius inside the range under heavy wheel zoom, across frames", () => {
        const camera = createArcRotateCamera(0, 1, 10, { x: 0, y: 0, z: 0 });
        const canvas = new FakeCanvas();
        const { scene, frame } = makeScene();
        const detach = attachLimitedOrbit(camera, canvas as unknown as HTMLCanvasElement, scene, 2, 20);

        for (let i = 0; i < 200; i++) {
            wheel(canvas, -5000); // zoom in hard
            frame();
            expect(camera.radius).toBeGreaterThanOrEqual(2);
            expect(camera.radius).toBeLessThanOrEqual(20);
        }
        expect(camera.radius).toBeCloseTo(2, 6);

        for (let i = 0; i < 200; i++) {
            wheel(canvas, 5000); // zoom out hard
            frame();
            expect(camera.radius).toBeGreaterThanOrEqual(2);
            expect(camera.radius).toBeLessThanOrEqual(20);
        }
        expect(camera.radius).toBeCloseTo(20, 6);
        detach();
    });

    it("keeps the radius inside the range during pinch, including extreme pinches", () => {
        const camera = createArcRotateCamera(0, 1, 10, { x: 0, y: 0, z: 0 });
        const canvas = new FakeCanvas();
        const { scene, frame } = makeScene();
        const detach = attachLimitedOrbit(camera, canvas as unknown as HTMLCanvasElement, scene, 2, 20);

        // Two fingers 100px apart, then spread to 10000px apart (radius would go to ~0.1).
        canvas.dispatchEvent(touchEvent("touchstart", [{ identifier: 1, clientX: 0, clientY: 0 }]));
        canvas.dispatchEvent(touchEvent("touchstart", [{ identifier: 2, clientX: 100, clientY: 0 }]));
        canvas.dispatchEvent(touchEvent("touchmove", [{ identifier: 2, clientX: 10000, clientY: 0 }]));
        frame();
        expect(camera.radius).toBeCloseTo(2, 6);

        // Pinch back together far past the start distance (radius would go to ~1000).
        canvas.dispatchEvent(touchEvent("touchmove", [{ identifier: 2, clientX: 1, clientY: 0 }]));
        frame();
        expect(camera.radius).toBeCloseTo(20, 6);

        canvas.dispatchEvent(touchEvent("touchend", [{ identifier: 1, clientX: 0, clientY: 0 }]));
        canvas.dispatchEvent(touchEvent("touchend", [{ identifier: 2, clientX: 1, clientY: 0 }]));
        detach();
    });

    it("brings an out-of-range camera inside the range as soon as it is attached", () => {
        const far = createArcRotateCamera(0, 1, 500, { x: 0, y: 0, z: 0 });
        const c1 = new FakeCanvas();
        const s1 = makeScene();
        const d1 = attachLimitedOrbit(far, c1 as unknown as HTMLCanvasElement, s1.scene, 2, 20);
        expect(far.radius).toBe(20);
        d1();

        const near = createArcRotateCamera(0, 1, 0.5, { x: 0, y: 0, z: 0 });
        const c2 = new FakeCanvas();
        const s2 = makeScene();
        const d2 = attachLimitedOrbit(near, c2 as unknown as HTMLCanvasElement, s2.scene, 2, 20);
        expect(near.radius).toBe(2);
        d2();
    });

    it("rejects an invalid range", () => {
        const camera = createArcRotateCamera(0, 1, 10, { x: 0, y: 0, z: 0 });
        const canvas = new FakeCanvas() as unknown as HTMLCanvasElement;
        const { scene } = makeScene();
        expect(() => attachLimitedOrbit(camera, canvas, scene, 20, 2)).toThrow(RangeError);
        expect(() => attachLimitedOrbit(camera, canvas, scene, 0, 2)).toThrow(RangeError);
        expect(() => attachLimitedOrbit(camera, canvas, scene, NaN, 2)).toThrow(RangeError);
    });

    it("removes all listeners and the per-frame hook on cleanup, and restores radius limits", () => {
        const camera = createArcRotateCamera(0, 1, 10, { x: 0, y: 0, z: 0 });
        const canvas = new FakeCanvas();
        const { scene, beforeRender, frame } = makeScene();
        const added: string[] = [];
        const removed: string[] = [];
        const origAdd = canvas.addEventListener.bind(canvas);
        const origRemove = canvas.removeEventListener.bind(canvas);
        canvas.addEventListener = ((type: string, l: any, o?: any) => {
            added.push(type);
            origAdd(type, l, o);
        }) as typeof canvas.addEventListener;
        canvas.removeEventListener = ((type: string, l: any, o?: any) => {
            removed.push(type);
            origRemove(type, l, o);
        }) as typeof canvas.removeEventListener;

        const detach = attachLimitedOrbit(camera, canvas as unknown as HTMLCanvasElement, scene, 2, 20);
        expect(beforeRender.length).toBe(1);
        expect(added.length).toBeGreaterThan(0);

        detach();
        detach(); // idempotent

        expect(beforeRender.length).toBe(0);
        expect([...removed].sort()).toEqual([...added].sort());
        expect(camera.lowerRadiusLimit).toBeUndefined();
        expect(camera.upperRadiusLimit).toBeUndefined();

        // After cleanup, wheel input does nothing and the radius is not bounded.
        const before = camera.radius;
        wheel(canvas, 5000);
        frame();
        expect(camera.radius).toBe(before);
        camera.radius = 100;
        expect(camera.radius).toBe(100);
    });
});
