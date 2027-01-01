import { describe, expect, it } from "vitest";
import { createArcRotateCamera } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { attachLimitedOrbit } from "./limited-orbit";

type Listener = (e: Event) => void;

/** Minimal canvas: records listeners and lets tests dispatch events into them. */
class FakeCanvas {
    readonly listeners = new Map<string, Set<Listener>>();

    addEventListener(type: string, fn: Listener): void {
        let set = this.listeners.get(type);
        if (!set) {
            set = new Set();
            this.listeners.set(type, set);
        }
        set.add(fn);
    }

    removeEventListener(type: string, fn: Listener): void {
        this.listeners.get(type)?.delete(fn);
    }

    setPointerCapture(): void {}
    releasePointerCapture(): void {}

    count(): number {
        let n = 0;
        for (const set of this.listeners.values()) n += set.size;
        return n;
    }

    dispatch(type: string, props: Record<string, unknown> = {}): void {
        const ev = new Event(type, { cancelable: true });
        Object.assign(ev, props);
        for (const fn of [...(this.listeners.get(type) ?? [])]) fn(ev);
    }
}

function touch(id: number, x: number, y: number) {
    return { identifier: id, clientX: x, clientY: y };
}

function setup(radius: number) {
    const canvas = new FakeCanvas();
    const scene = { _beforeRender: [] as Array<() => void> };
    const camera: ArcRotateCamera = createArcRotateCamera(0, Math.PI / 2, radius, { x: 0, y: 0, z: 0 });
    const runFrame = () => {
        for (const fn of [...scene._beforeRender]) fn();
    };
    return {
        canvas,
        scene,
        camera,
        runFrame,
        asCanvas: canvas as unknown as HTMLCanvasElement,
        asScene: scene as unknown as SceneContext,
    };
}

describe("attachLimitedOrbit", () => {
    it("moves a camera that starts too far out inside the range immediately", () => {
        const s = setup(100);
        const detach = attachLimitedOrbit(s.camera, s.asCanvas, s.asScene, 5, 20);
        expect(s.camera.radius).toBe(20);
        detach();
    });

    it("moves a camera that starts too close inside the range immediately", () => {
        const s = setup(0.5);
        const detach = attachLimitedOrbit(s.camera, s.asCanvas, s.asScene, 5, 20);
        expect(s.camera.radius).toBe(5);
        detach();
    });

    it("keeps the radius in range every frame under hard wheel zoom in and out", () => {
        const s = setup(10);
        const detach = attachLimitedOrbit(s.camera, s.asCanvas, s.asScene, 5, 20);

        for (let i = 0; i < 300; i++) {
            s.canvas.dispatch("wheel", { deltaY: -5000 });
            s.runFrame();
            expect(s.camera.radius).toBeGreaterThanOrEqual(5);
            expect(s.camera.radius).toBeLessThanOrEqual(20);
        }
        expect(s.camera.radius).toBe(5);

        for (let i = 0; i < 300; i++) {
            s.canvas.dispatch("wheel", { deltaY: 1e6 });
            s.runFrame();
            expect(s.camera.radius).toBeGreaterThanOrEqual(5);
            expect(s.camera.radius).toBeLessThanOrEqual(20);
        }
        expect(s.camera.radius).toBe(20);
        detach();
    });

    it("keeps the radius in range under extreme pinch zoom in and out", () => {
        const s = setup(10);
        const detach = attachLimitedOrbit(s.camera, s.asCanvas, s.asScene, 5, 20);

        s.canvas.dispatch("touchstart", { changedTouches: [touch(1, 0, 0), touch(2, 100, 0)] });
        // Fingers spread far apart: radius would shrink far below the minimum.
        s.canvas.dispatch("touchmove", { changedTouches: [touch(2, 100000, 0)] });
        expect(s.camera.radius).toBe(5);
        // Fingers pinched almost together: radius would grow far above the maximum.
        s.canvas.dispatch("touchmove", { changedTouches: [touch(2, 0.5, 0)] });
        expect(s.camera.radius).toBe(20);
        s.canvas.dispatch("touchend", { changedTouches: [touch(1, 0, 0), touch(2, 0.5, 0)] });
        detach();
    });

    it("removes every canvas listener, the per-frame hook, and the limits on cleanup", () => {
        const s = setup(10);
        const detach = attachLimitedOrbit(s.camera, s.asCanvas, s.asScene, 5, 20);
        expect(s.canvas.count()).toBeGreaterThan(0);
        expect(s.scene._beforeRender.length).toBe(1);

        detach();
        expect(s.canvas.count()).toBe(0);
        expect(s.scene._beforeRender.length).toBe(0);
        expect(s.camera.lowerRadiusLimit).toBeUndefined();
        expect(s.camera.upperRadiusLimit).toBeUndefined();

        // Input after cleanup must not change the camera.
        const before = s.camera.radius;
        s.canvas.dispatch("wheel", { deltaY: -5000 });
        s.runFrame();
        expect(s.camera.radius).toBe(before);

        // Calling cleanup again is harmless.
        expect(() => detach()).not.toThrow();
    });

    it("rejects invalid ranges", () => {
        const s = setup(10);
        expect(() => attachLimitedOrbit(s.camera, s.asCanvas, s.asScene, 20, 5)).toThrow(RangeError);
        expect(() => attachLimitedOrbit(s.camera, s.asCanvas, s.asScene, 0, 5)).toThrow(RangeError);
        expect(() => attachLimitedOrbit(s.camera, s.asCanvas, s.asScene, NaN, 5)).toThrow(RangeError);
        expect(s.canvas.count()).toBe(0);
    });
});
