import { describe, expect, it } from "vitest";
import { createArcRotateCamera } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { attachLimitedOrbit } from "./limited-orbit";

type Handler = (e: any) => void;

/** Just enough of HTMLCanvasElement for attachControl: records listeners. */
function fakeCanvas() {
    const listeners = new Map<string, Array<{ handler: Handler; options?: unknown }>>();
    const canvas = {
        addEventListener(type: string, handler: Handler, options?: unknown) {
            const list = listeners.get(type) ?? [];
            list.push({ handler, options });
            listeners.set(type, list);
        },
        removeEventListener(type: string, handler: Handler) {
            const list = listeners.get(type) ?? [];
            listeners.set(
                type,
                list.filter((l) => l.handler !== handler),
            );
        },
        setPointerCapture() {},
        releasePointerCapture() {},
        fire(type: string, event: any) {
            for (const l of [...(listeners.get(type) ?? [])]) l.handler({ preventDefault() {}, ...event });
        },
        count() {
            let n = 0;
            for (const list of listeners.values()) n += list.length;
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
    return { scene: scene as unknown as SceneContext, raw: scene, frame };
}

function touch(id: number, x: number, y: number) {
    return { identifier: id, clientX: x, clientY: y };
}

function setup(radius: number) {
    const camera: ArcRotateCamera = createArcRotateCamera(0, Math.PI / 2, radius, { x: 0, y: 0, z: 0 });
    const canvas = fakeCanvas();
    const { scene, raw, frame } = fakeScene();
    return { camera, canvas, scene, raw, frame };
}

describe("attachLimitedOrbit", () => {
    it("brings a camera that starts outside the range in as soon as it is called", () => {
        const far = setup(50);
        attachLimitedOrbit(far.camera, far.canvas as any, far.scene, 2, 10);
        expect(far.camera.radius).toBe(10);

        const near = setup(0.5);
        attachLimitedOrbit(near.camera, near.canvas as any, near.scene, 2, 10);
        expect(near.camera.radius).toBe(2);
    });

    it("keeps the radius at the maximum under repeated wheel zoom-out with inertia", () => {
        const t = setup(5);
        attachLimitedOrbit(t.camera, t.canvas as any, t.scene, 2, 10);
        for (let i = 0; i < 200; i++) {
            t.canvas.fire("wheel", { deltaY: 400 });
            t.frame();
            expect(t.camera.radius).toBeGreaterThanOrEqual(2);
            expect(t.camera.radius).toBeLessThanOrEqual(10);
        }
        expect(t.camera.radius).toBe(10);
        // the wall also drops the momentum that would have pushed past it
        expect(t.camera.inertialRadiusOffset).toBe(0);
    });

    it("keeps the radius at the minimum under repeated wheel zoom-in", () => {
        const t = setup(5);
        attachLimitedOrbit(t.camera, t.canvas as any, t.scene, 2, 10);
        for (let i = 0; i < 200; i++) {
            t.canvas.fire("wheel", { deltaY: -400 });
            t.frame();
            expect(t.camera.radius).toBeGreaterThanOrEqual(2);
            expect(t.camera.radius).toBeLessThanOrEqual(10);
        }
        expect(t.camera.radius).toBe(2);
    });

    it("clamps pinch zoom in both directions", () => {
        const t = setup(5);
        attachLimitedOrbit(t.camera, t.canvas as any, t.scene, 2, 10);

        // two fingers 100 px apart, then pulled to 1 px apart: zoom out, past the max
        t.canvas.fire("touchstart", { changedTouches: [touch(1, 0, 0), touch(2, 100, 0)] });
        t.canvas.fire("touchmove", { changedTouches: [touch(2, 1, 0)] });
        expect(t.camera.radius).toBe(10);

        // pushed out to 10000 px apart: zoom in, past the min
        t.canvas.fire("touchmove", { changedTouches: [touch(2, 10000, 0)] });
        expect(t.camera.radius).toBe(2);
    });

    it("still orbits on drag and stays in range", () => {
        const t = setup(5);
        attachLimitedOrbit(t.camera, t.canvas as any, t.scene, 2, 10);
        const alpha0 = t.camera.alpha;
        t.canvas.fire("pointerdown", { button: 0, pointerType: "mouse", pointerId: 1, clientX: 100, clientY: 100 });
        t.canvas.fire("pointermove", { pointerId: 1, clientX: 160, clientY: 100 });
        t.canvas.fire("pointerup", { pointerId: 1, button: 0, clientX: 160, clientY: 100 });
        for (let i = 0; i < 30; i++) t.frame();
        expect(t.camera.alpha).not.toBe(alpha0);
        expect(t.camera.radius).toBe(5);
    });

    it("on detach removes every canvas listener and the frame hook, and restores the radius bounds", () => {
        const t = setup(5);
        const before = t.canvas.count();
        const hooksBefore = t.raw._beforeRender.length;
        const lowerBefore = t.camera.lowerRadiusLimit;
        const upperBefore = t.camera.upperRadiusLimit;

        const detach = attachLimitedOrbit(t.camera, t.canvas as any, t.scene, 2, 10);
        expect(t.canvas.count()).toBeGreaterThan(before);
        expect(t.raw._beforeRender.length).toBe(hooksBefore + 1);

        detach();
        expect(t.canvas.count()).toBe(before);
        expect(t.raw._beforeRender.length).toBe(hooksBefore);
        expect(t.camera.lowerRadiusLimit).toBe(lowerBefore);
        expect(t.camera.upperRadiusLimit).toBe(upperBefore);

        // after detaching, wheel input no longer reaches the camera
        t.canvas.fire("wheel", { deltaY: 400 });
        t.frame();
        expect(t.camera.radius).toBe(5);

        // calling it again is safe
        expect(() => detach()).not.toThrow();
    });

    it("rejects an invalid range", () => {
        const t = setup(5);
        expect(() => attachLimitedOrbit(t.camera, t.canvas as any, t.scene, 10, 2)).toThrow(RangeError);
        expect(() => attachLimitedOrbit(t.camera, t.canvas as any, t.scene, 0, 2)).toThrow(RangeError);
        expect(() => attachLimitedOrbit(t.camera, t.canvas as any, t.scene, 1, Number.NaN)).toThrow(RangeError);
        expect(t.canvas.count()).toBe(0);
    });
});
