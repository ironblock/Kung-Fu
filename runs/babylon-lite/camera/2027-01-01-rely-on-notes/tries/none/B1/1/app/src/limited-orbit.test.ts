import { describe, expect, it } from "vitest";
import { createArcRotateCamera } from "@babylonjs/lite";
import type { SceneContext } from "@babylonjs/lite";
import { attachLimitedOrbit } from "./limited-orbit";

type Listener = (e: any) => void;

/** Minimal canvas: an EventTarget that also tracks listener add/remove counts. */
function makeCanvas() {
    const target = new EventTarget();
    let live = 0;
    const add = target.addEventListener.bind(target);
    const remove = target.removeEventListener.bind(target);
    (target as any).addEventListener = (type: string, fn: Listener, opts?: any) => {
        live++;
        add(type, fn, opts);
    };
    (target as any).removeEventListener = (type: string, fn: Listener, opts?: any) => {
        live--;
        remove(type, fn, opts);
    };
    (target as any).setPointerCapture = () => {};
    (target as any).releasePointerCapture = () => {};
    return { canvas: target as unknown as HTMLCanvasElement, liveListeners: () => live };
}

function makeScene() {
    const beforeRender: Array<(dt: number) => void> = [];
    return { scene: { _beforeRender: beforeRender } as unknown as SceneContext, beforeRender };
}

function frame(beforeRender: Array<(dt: number) => void>) {
    for (const cb of [...beforeRender]) cb(16);
}

function wheel(canvas: HTMLCanvasElement, deltaY: number) {
    const ev = new Event("wheel", { cancelable: true }) as any;
    ev.deltaY = deltaY;
    canvas.dispatchEvent(ev);
}

function touch(canvas: HTMLCanvasElement, type: string, touches: Array<{ id: number; x: number; y: number }>) {
    const ev = new Event(type, { cancelable: true }) as any;
    ev.changedTouches = touches.map((t) => ({ identifier: t.id, clientX: t.x, clientY: t.y }));
    canvas.dispatchEvent(ev);
}

describe("attachLimitedOrbit", () => {
    it("clamps an out-of-range camera as soon as it is attached", () => {
        const { canvas } = makeCanvas();
        const { scene } = makeScene();
        const camera = createArcRotateCamera(0, 1, 100, { x: 0, y: 0, z: 0 });
        const detach = attachLimitedOrbit(camera, canvas, scene, 2, 10);
        expect(camera.radius).toBe(10);
        detach();

        const camera2 = createArcRotateCamera(0, 1, 0.5, { x: 0, y: 0, z: 0 });
        const detach2 = attachLimitedOrbit(camera2, canvas, scene, 2, 10);
        expect(camera2.radius).toBe(2);
        detach2();
    });

    it("keeps the radius inside the range under heavy wheel input, and zoom still works", () => {
        const { canvas } = makeCanvas();
        const { scene, beforeRender } = makeScene();
        const camera = createArcRotateCamera(0, 1, 5, { x: 0, y: 0, z: 0 });
        const detach = attachLimitedOrbit(camera, canvas, scene, 2, 10);

        // Scroll hard outwards for many frames.
        for (let i = 0; i < 50; i++) {
            wheel(canvas, 5000);
            frame(beforeRender);
            expect(camera.radius).toBeGreaterThanOrEqual(2);
            expect(camera.radius).toBeLessThanOrEqual(10);
        }
        expect(camera.radius).toBe(10);

        // Zoom back in: it must move again, and never go below the minimum.
        for (let i = 0; i < 200; i++) {
            wheel(canvas, -5000);
            frame(beforeRender);
            expect(camera.radius).toBeGreaterThanOrEqual(2);
            expect(camera.radius).toBeLessThanOrEqual(10);
        }
        expect(camera.radius).toBe(2);
        detach();
    });

    it("keeps the radius inside the range during pinch zoom", () => {
        const { canvas } = makeCanvas();
        const { scene, beforeRender } = makeScene();
        const camera = createArcRotateCamera(0, 1, 5, { x: 0, y: 0, z: 0 });
        const detach = attachLimitedOrbit(camera, canvas, scene, 2, 10);

        touch(canvas, "touchstart", [{ id: 1, x: 100, y: 100 }]);
        touch(canvas, "touchstart", [{ id: 2, x: 110, y: 100 }]);
        // Spread fingers very far apart: radius would be tiny without the clamp.
        touch(canvas, "touchmove", [{ id: 2, x: 10000, y: 100 }]);
        frame(beforeRender);
        expect(camera.radius).toBe(2);

        // Pinch very close together: radius would be huge without the clamp.
        touch(canvas, "touchmove", [{ id: 2, x: 100.01, y: 100 }]);
        frame(beforeRender);
        expect(camera.radius).toBe(10);
        detach();
    });

    it("removes every canvas listener and the per-frame hook on cleanup", () => {
        const { canvas, liveListeners } = makeCanvas();
        const { scene, beforeRender } = makeScene();
        const camera = createArcRotateCamera(0, 1, 5, { x: 0, y: 0, z: 0 });
        const before = liveListeners();
        const detach = attachLimitedOrbit(camera, canvas, scene, 2, 10);
        expect(liveListeners()).toBeGreaterThan(before);
        expect(beforeRender.length).toBe(1);

        detach();
        expect(liveListeners()).toBe(before);
        expect(beforeRender.length).toBe(0);

        // Idempotent.
        detach();
        expect(liveListeners()).toBe(before);
        expect(beforeRender.length).toBe(0);

        // After cleanup, wheel input no longer affects the camera.
        const radiusBefore = camera.radius;
        wheel(canvas, 5000);
        frame(beforeRender);
        expect(camera.radius).toBe(radiusBefore);
    });

    it("restores the camera's previous radius limits on cleanup", () => {
        const { canvas } = makeCanvas();
        const { scene } = makeScene();
        const camera = createArcRotateCamera(0, 1, 5, { x: 0, y: 0, z: 0 });
        const detach = attachLimitedOrbit(camera, canvas, scene, 2, 10);
        expect(camera.lowerRadiusLimit).toBe(2);
        expect(camera.upperRadiusLimit).toBe(10);
        detach();
        expect(camera.lowerRadiusLimit).toBeUndefined();
        expect(camera.upperRadiusLimit).toBeUndefined();
    });

    it("rejects an invalid range", () => {
        const { canvas } = makeCanvas();
        const { scene } = makeScene();
        const camera = createArcRotateCamera(0, 1, 5, { x: 0, y: 0, z: 0 });
        expect(() => attachLimitedOrbit(camera, canvas, scene, 0, 10)).toThrow(RangeError);
        expect(() => attachLimitedOrbit(camera, canvas, scene, 10, 2)).toThrow(RangeError);
        expect(() => attachLimitedOrbit(camera, canvas, scene, NaN, 10)).toThrow(RangeError);
    });
});
