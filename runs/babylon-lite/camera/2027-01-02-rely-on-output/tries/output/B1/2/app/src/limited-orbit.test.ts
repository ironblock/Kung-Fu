import { describe, expect, it } from "vitest";
import { createArcRotateCamera } from "@babylonjs/lite";
import type { SceneContext } from "@babylonjs/lite";
import { attachLimitedOrbit } from "./limited-orbit";

class FakeCanvas extends EventTarget {
    setPointerCapture(): void {}
    releasePointerCapture(): void {}
}

function makeScene(): { scene: SceneContext; frame: () => void; hooks: (() => void)[] } {
    const hooks: (() => void)[] = [];
    const scene = { _beforeRender: hooks } as unknown as SceneContext;
    return {
        scene,
        hooks,
        frame: () => {
            for (const hook of [...hooks]) hook();
        },
    };
}

function wheel(canvas: EventTarget, deltaY: number): void {
    const ev = new Event("wheel", { cancelable: true });
    Object.assign(ev, { deltaY });
    canvas.dispatchEvent(ev);
}

function touches(canvas: EventTarget, type: "touchstart" | "touchmove" | "touchend", list: { id: number; x: number; y: number }[]): void {
    const ev = new Event(type, { cancelable: true });
    Object.assign(ev, {
        changedTouches: list.map((t) => ({ identifier: t.id, clientX: t.x, clientY: t.y })),
    });
    canvas.dispatchEvent(ev);
}

describe("attachLimitedOrbit", () => {
    it("moves a camera that starts outside the range inside immediately", () => {
        const { scene } = makeScene();
        const canvas = new FakeCanvas() as unknown as HTMLCanvasElement;

        const far = createArcRotateCamera(0, 1, 100, { x: 0, y: 0, z: 0 });
        const detachFar = attachLimitedOrbit(far, canvas, scene, 2, 10);
        expect(far.radius).toBe(10);
        detachFar();

        const near = createArcRotateCamera(0, 1, 0.5, { x: 0, y: 0, z: 0 });
        const detachNear = attachLimitedOrbit(near, canvas, scene, 2, 10);
        expect(near.radius).toBe(2);
        detachNear();
    });

    it("keeps the radius within range on every frame under hard wheel zooming", () => {
        const { scene, frame } = makeScene();
        const canvas = new FakeCanvas();
        const camera = createArcRotateCamera(0, 1, 5, { x: 0, y: 0, z: 0 });
        const detach = attachLimitedOrbit(camera, canvas as unknown as HTMLCanvasElement, scene, 2, 10);

        const directions = [-1, 1];
        for (let i = 0; i < 300; i++) {
            wheel(canvas, directions[Math.floor(i / 37) % 2] * 5000);
            frame();
            expect(camera.radius).toBeGreaterThanOrEqual(2);
            expect(camera.radius).toBeLessThanOrEqual(10);
        }
        // Zooming still works: push out hard, then confirm we reached the far limit.
        wheel(canvas, 5000);
        frame();
        expect(camera.radius).toBe(10);
        wheel(canvas, -5000);
        frame();
        expect(camera.radius).toBeLessThan(10);
        detach();
    });

    it("keeps the radius within range during a pinch", () => {
        const { scene, frame } = makeScene();
        const canvas = new FakeCanvas();
        const camera = createArcRotateCamera(0, 1, 5, { x: 0, y: 0, z: 0 });
        const detach = attachLimitedOrbit(camera, canvas as unknown as HTMLCanvasElement, scene, 2, 10);

        touches(canvas, "touchstart", [{ id: 1, x: 0, y: 0 }, { id: 2, x: 100, y: 0 }]);
        // Fingers spread far apart: radius would shrink well below 2 without the limit.
        touches(canvas, "touchmove", [{ id: 1, x: -2000, y: 0 }, { id: 2, x: 2100, y: 0 }]);
        frame();
        expect(camera.radius).toBe(2);
        // Fingers pinched together: radius would grow well above 10 without the limit.
        touches(canvas, "touchmove", [{ id: 1, x: 49, y: 0 }, { id: 2, x: 51, y: 0 }]);
        frame();
        expect(camera.radius).toBe(10);
        touches(canvas, "touchend", [{ id: 1, x: 49, y: 0 }, { id: 2, x: 51, y: 0 }]);
        detach();
    });

    it("removes its listeners, per-frame hook and limits when detached", () => {
        const { scene, frame, hooks } = makeScene();
        const canvas = new FakeCanvas();
        const camera = createArcRotateCamera(0, 1, 5, { x: 0, y: 0, z: 0 });
        const detach = attachLimitedOrbit(camera, canvas as unknown as HTMLCanvasElement, scene, 2, 10);
        expect(hooks.length).toBe(1);

        detach();
        detach(); // idempotent
        expect(hooks.length).toBe(0);
        expect(camera.lowerRadiusLimit).toBeUndefined();
        expect(camera.upperRadiusLimit).toBeUndefined();

        wheel(canvas, 5000);
        frame();
        expect(camera.radius).toBeLessThan(2);
        expect(camera.radius).toBeGreaterThan(0);
    });

    it("rejects an invalid range", () => {
        const { scene } = makeScene();
        const canvas = new FakeCanvas() as unknown as HTMLCanvasElement;
        const camera = createArcRotateCamera(0, 1, 5, { x: 0, y: 0, z: 0 });
        expect(() => attachLimitedOrbit(camera, canvas, scene, 10, 2)).toThrow(RangeError);
        expect(() => attachLimitedOrbit(camera, canvas, scene, 0, 2)).toThrow(RangeError);
        expect(() => attachLimitedOrbit(camera, canvas, scene, 1, Number.NaN)).toThrow(RangeError);
    });
});
