import { describe, expect, it } from "vitest";
import { createArcRotateCamera } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { attachLimitedOrbit } from "./limited-orbit.ts";

/** Minimal canvas: a real EventTarget that also records listener registrations. */
class FakeCanvas extends EventTarget {
    captured = new Set<number>();
    setPointerCapture(id: number) {
        this.captured.add(id);
    }
    releasePointerCapture(id: number) {
        this.captured.delete(id);
    }
}

function makeScene(): SceneContext {
    return { _beforeRender: [] as (() => void)[] } as unknown as SceneContext;
}

function frame(scene: SceneContext) {
    for (const fn of [...(scene as unknown as { _beforeRender: (() => void)[] })._beforeRender]) fn();
}

function wheel(canvas: FakeCanvas, deltaY: number) {
    const e = new Event("wheel", { cancelable: true }) as Event & { deltaY: number };
    e.deltaY = deltaY;
    canvas.dispatchEvent(e);
}

function touches(canvas: FakeCanvas, type: string, list: { id: number; x: number; y: number }[]) {
    const e = new Event(type, { cancelable: true }) as Event & { changedTouches: unknown };
    e.changedTouches = list.map((t) => ({ identifier: t.id, clientX: t.x, clientY: t.y }));
    canvas.dispatchEvent(e);
}

function pinchTo(canvas: FakeCanvas, gap: number) {
    // Two fingers on a horizontal line, `gap` pixels apart.
    touches(canvas, "touchmove", [
        { id: 1, x: 100, y: 100 },
        { id: 2, x: 100 + gap, y: 100 },
    ]);
}

const MIN = 2;
const MAX = 10;

function setup(radius = 5) {
    const camera: ArcRotateCamera = createArcRotateCamera(0, Math.PI / 2, radius, { x: 0, y: 0, z: 0 });
    const canvas = new FakeCanvas();
    const scene = makeScene();
    const detach = attachLimitedOrbit(camera, canvas as unknown as HTMLCanvasElement, scene, MIN, MAX);
    return { camera, canvas, scene, detach };
}

describe("attachLimitedOrbit", () => {
    it("moves a camera that starts outside the range inside as soon as it is called", () => {
        const low = setup(0.5);
        expect(low.camera.radius).toBe(MIN);
        low.detach();

        const high = setup(50);
        expect(high.camera.radius).toBe(MAX);
        high.detach();
    });

    it("keeps the radius in range on every frame under aggressive wheel input", () => {
        const { camera, canvas, scene, detach } = setup();
        for (let i = 0; i < 500; i++) {
            wheel(canvas, i % 2 === 0 ? -5000 : 5000); // alternate hard zoom in and out
            if (i % 3 === 0) wheel(canvas, -20000);
            frame(scene);
            expect(camera.radius).toBeGreaterThanOrEqual(MIN);
            expect(camera.radius).toBeLessThanOrEqual(MAX);
        }
        detach();
    });

    it("keeps the radius in range under aggressive pinch input", () => {
        const { camera, canvas, scene, detach } = setup();
        touches(canvas, "touchstart", [
            { id: 1, x: 100, y: 100 },
            { id: 2, x: 200, y: 100 },
        ]);
        for (const gap of [1, 1000, 2, 5000, 1, 800, 3]) {
            pinchTo(canvas, gap);
            frame(scene);
            expect(camera.radius).toBeGreaterThanOrEqual(MIN);
            expect(camera.radius).toBeLessThanOrEqual(MAX);
        }
        detach();
    });

    it("still zooms inside the range", () => {
        const { camera, canvas, scene, detach } = setup(5);
        wheel(canvas, -300); // zoom in
        for (let i = 0; i < 120; i++) frame(scene);
        expect(camera.radius).toBeLessThan(5);
        expect(camera.radius).toBeGreaterThanOrEqual(MIN);
        detach();
    });

    it("removes canvas listeners and the per-frame hook on cleanup", () => {
        const { camera, canvas, scene, detach } = setup();
        expect((scene as unknown as { _beforeRender: unknown[] })._beforeRender.length).toBe(1);

        // Spy on the canvas's listener registrations.
        const added: string[] = [];
        const removed: string[] = [];
        const origAdd = canvas.addEventListener.bind(canvas);
        const origRemove = canvas.removeEventListener.bind(canvas);
        canvas.addEventListener = ((t: string, l: EventListenerOrEventListenerObject, o?: unknown) => {
            added.push(t);
            origAdd(t, l, o as AddEventListenerOptions);
        }) as typeof canvas.addEventListener;
        canvas.removeEventListener = ((t: string, l: EventListenerOrEventListenerObject, o?: unknown) => {
            removed.push(t);
            origRemove(t, l, o as EventListenerOptions);
        }) as typeof canvas.removeEventListener;

        detach();
        expect(new Set(removed)).toEqual(new Set(["pointerdown", "pointermove", "pointerup", "wheel", "contextmenu", "touchstart", "touchmove", "touchend", "gesturestart", "gesturechange", "gestureend"]));
        expect((scene as unknown as { _beforeRender: unknown[] })._beforeRender.length).toBe(0);

        // After cleanup, input no longer moves the camera and no limit is enforced.
        const before = camera.radius;
        wheel(canvas, -5000);
        for (let i = 0; i < 60; i++) frame(scene);
        expect(camera.radius).toBe(before);
        expect(camera.lowerRadiusLimit).toBeUndefined();
        expect(camera.upperRadiusLimit).toBeUndefined();

        // Calling it again is harmless.
        expect(() => detach()).not.toThrow();
    });

    it("rejects an invalid range", () => {
        const camera = createArcRotateCamera(0, 1, 5, { x: 0, y: 0, z: 0 });
        expect(() => attachLimitedOrbit(camera, new FakeCanvas() as unknown as HTMLCanvasElement, makeScene(), 10, 2)).toThrow(RangeError);
        expect(() => attachLimitedOrbit(camera, new FakeCanvas() as unknown as HTMLCanvasElement, makeScene(), 0, 2)).toThrow(RangeError);
    });
});
