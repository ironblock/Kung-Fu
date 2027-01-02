import { describe, expect, it } from "vitest";
import { createArcRotateCamera } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { attachLimitedOrbit } from "./limited-orbit";

type Listener = (e: any) => void;

/** Minimal canvas stand-in that records listener adds and removes. */
class FakeCanvas {
    listeners = new Map<string, Set<Listener>>();
    added = 0;
    removed = 0;
    addEventListener(type: string, fn: Listener) {
        if (!this.listeners.has(type)) this.listeners.set(type, new Set());
        this.listeners.get(type)!.add(fn);
        this.added++;
    }
    removeEventListener(type: string, fn: Listener) {
        if (this.listeners.get(type)?.delete(fn)) this.removed++;
    }
    setPointerCapture() {}
    releasePointerCapture() {}
    count(): number {
        let n = 0;
        for (const s of this.listeners.values()) n += s.size;
        return n;
    }
    dispatch(type: string, event: any) {
        for (const fn of [...(this.listeners.get(type) ?? [])]) fn({ preventDefault() {}, ...event });
    }
}

function makeScene() {
    const scene = { _beforeRender: [] as Array<(d: number) => void> };
    return { scene, asScene: scene as unknown as SceneContext };
}

function runFrame(scene: { _beforeRender: Array<(d: number) => void> }) {
    for (const cb of [...scene._beforeRender]) cb(1 / 60);
}

function makeCamera(radius: number): ArcRotateCamera {
    return createArcRotateCamera(0, Math.PI / 2, radius, { x: 0, y: 0, z: 0 });
}

function touch(id: number, x: number, y: number) {
    return { identifier: id, clientX: x, clientY: y };
}

describe("attachLimitedOrbit", () => {
    it("brings a camera that starts too far out inside the range immediately", () => {
        const camera = makeCamera(100);
        const { asScene } = makeScene();
        const detach = attachLimitedOrbit(camera, new FakeCanvas() as any, asScene, 2, 10);
        expect(camera.radius).toBe(10);
        detach();
    });

    it("brings a camera that starts too close in inside the range immediately", () => {
        const camera = makeCamera(0.5);
        const { asScene } = makeScene();
        const detach = attachLimitedOrbit(camera, new FakeCanvas() as any, asScene, 2, 10);
        expect(camera.radius).toBe(2);
        detach();
    });

    it("keeps the radius in range on every frame while wheel zooming hard in and out", () => {
        const camera = makeCamera(5);
        const canvas = new FakeCanvas();
        const { scene, asScene } = makeScene();
        const detach = attachLimitedOrbit(camera, canvas as any, asScene, 2, 10);
        const deltas = [-5000, 5000, 300, -300, 20000, -20000];
        for (let i = 0; i < 400; i++) {
            canvas.dispatch("wheel", { deltaY: deltas[i % deltas.length] });
            runFrame(scene);
            expect(camera.radius).toBeGreaterThanOrEqual(2);
            expect(camera.radius).toBeLessThanOrEqual(10);
        }
        detach();
    });

    it("keeps the radius in range while pinching hard", () => {
        const camera = makeCamera(5);
        const canvas = new FakeCanvas();
        const { scene, asScene } = makeScene();
        const detach = attachLimitedOrbit(camera, canvas as any, asScene, 2, 10);
        // Fingers start 100px apart, then spread far apart and pinch very close.
        canvas.dispatch("touchstart", { changedTouches: [touch(1, 0, 0), touch(2, 100, 0)] });
        const gaps = [10000, 1, 5000, 0.5, 200, 100000];
        for (const gap of gaps) {
            canvas.dispatch("touchmove", { changedTouches: [touch(2, gap, 0)] });
            runFrame(scene);
            expect(camera.radius).toBeGreaterThanOrEqual(2);
            expect(camera.radius).toBeLessThanOrEqual(10);
        }
        detach();
    });

    it("rejects invalid bounds", () => {
        const { asScene } = makeScene();
        const canvas = new FakeCanvas() as any;
        expect(() => attachLimitedOrbit(makeCamera(5), canvas, asScene, 0, 10)).toThrow(RangeError);
        expect(() => attachLimitedOrbit(makeCamera(5), canvas, asScene, 10, 2)).toThrow(RangeError);
        expect(() => attachLimitedOrbit(makeCamera(5), canvas, asScene, 1, Number.NaN)).toThrow(RangeError);
    });

    it("cleanup removes every canvas listener, the frame hook, and the radius limits", () => {
        const camera = makeCamera(5);
        const canvas = new FakeCanvas();
        const { scene, asScene } = makeScene();
        const before = canvas.count();
        const detach = attachLimitedOrbit(camera, canvas as any, asScene, 2, 10);
        expect(canvas.count()).toBeGreaterThan(before);
        expect(scene._beforeRender.length).toBeGreaterThan(0);

        detach();
        expect(canvas.count()).toBe(before);
        expect(canvas.added).toBe(canvas.removed);
        expect(scene._beforeRender.length).toBe(0);
        expect(camera.lowerRadiusLimit).toBeUndefined();
        expect(camera.upperRadiusLimit).toBeUndefined();

        // After cleanup, wheel input does nothing...
        canvas.dispatch("wheel", { deltaY: 5000 });
        runFrame(scene);
        expect(camera.radius).toBe(5);
        // ...and direct writes are no longer clamped to the old bounds.
        camera.radius = 50;
        expect(camera.radius).toBe(50);
    });

    it("cleanup is safe to call twice", () => {
        const canvas = new FakeCanvas();
        const { scene, asScene } = makeScene();
        const detach = attachLimitedOrbit(makeCamera(5), canvas as any, asScene, 2, 10);
        detach();
        expect(() => detach()).not.toThrow();
        expect(canvas.count()).toBe(0);
        expect(scene._beforeRender.length).toBe(0);
    });
});
