import { describe, expect, it } from "vitest";
import { createArcRotateCamera } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { attachLimitedOrbit } from "./limited-orbit";

type Handler = (e: any) => void;

/** Minimal canvas stand-in that records listeners so tests can fire them. */
function fakeCanvas() {
    const listeners = new Map<string, Set<Handler>>();
    const canvas = {
        addEventListener(type: string, h: Handler) {
            if (!listeners.has(type)) listeners.set(type, new Set());
            listeners.get(type)!.add(h);
        },
        removeEventListener(type: string, h: Handler) {
            listeners.get(type)?.delete(h);
        },
        setPointerCapture() {},
        releasePointerCapture() {},
    };
    const fire = (type: string, e: any) => {
        for (const h of [...(listeners.get(type) ?? [])]) h({ preventDefault() {}, ...e });
    };
    const count = () => [...listeners.values()].reduce((n, s) => n + s.size, 0);
    return { canvas: canvas as unknown as HTMLCanvasElement, fire, count };
}

/** Scene stand-in: only the per-frame hook list that the controls use. */
function fakeScene() {
    const scene = { _beforeRender: [] as (() => void)[] };
    const frame = () => {
        for (const fn of [...scene._beforeRender]) fn();
    };
    return { scene: scene as unknown as SceneContext, raw: scene, frame };
}

function makeCamera(radius: number): ArcRotateCamera {
    return createArcRotateCamera(0.5, 1.2, radius, { x: 0, y: 0, z: 0 });
}

const touch = (identifier: number, clientX: number, clientY: number) => ({ identifier, clientX, clientY });

describe("attachLimitedOrbit", () => {
    it("keeps radius inside the range under hard wheel zooming, every frame", () => {
        const camera = makeCamera(5);
        const { canvas, fire } = fakeCanvas();
        const { scene, frame } = fakeScene();
        attachLimitedOrbit(camera, canvas, scene, 2, 20);

        for (let i = 0; i < 500; i++) {
            // Big swings in both directions, including bursts with no frame in between.
            const deltaY = i % 7 < 4 ? -400 : 400;
            fire("wheel", { deltaY });
            if (i % 3 === 0) {
                fire("wheel", { deltaY });
                fire("wheel", { deltaY });
            }
            frame();
            expect(camera.radius).toBeGreaterThanOrEqual(2);
            expect(camera.radius).toBeLessThanOrEqual(20);
        }
    });

    it("can still zoom in and out inside the range", () => {
        const camera = makeCamera(10);
        const { canvas, fire } = fakeCanvas();
        const { scene, frame } = fakeScene();
        attachLimitedOrbit(camera, canvas, scene, 2, 20);

        fire("wheel", { deltaY: -200 }); // zoom in
        for (let i = 0; i < 60; i++) frame();
        expect(camera.radius).toBeLessThan(10);
        expect(camera.radius).toBeGreaterThanOrEqual(2);

        const before = camera.radius;
        fire("wheel", { deltaY: 200 }); // zoom out
        for (let i = 0; i < 60; i++) frame();
        expect(camera.radius).toBeGreaterThan(before);
        expect(camera.radius).toBeLessThanOrEqual(20);
    });

    it("keeps radius inside the range under hard pinching", () => {
        const camera = makeCamera(10);
        const { canvas, fire } = fakeCanvas();
        const { scene, frame } = fakeScene();
        attachLimitedOrbit(camera, canvas, scene, 2, 20);

        // Pinch in far past the minimum, then spread far past the maximum.
        fire("touchstart", { changedTouches: [touch(1, 100, 100), touch(2, 200, 100)] });
        for (let d = 100; d >= 1; d -= 5) {
            fire("touchmove", { changedTouches: [touch(2, 100 + d, 100)] });
            frame();
            expect(camera.radius).toBeGreaterThanOrEqual(2);
            expect(camera.radius).toBeLessThanOrEqual(20);
        }
        for (let d = 1; d <= 2000; d += 50) {
            fire("touchmove", { changedTouches: [touch(2, 100 + d, 100)] });
            frame();
            expect(camera.radius).toBeGreaterThanOrEqual(2);
            expect(camera.radius).toBeLessThanOrEqual(20);
        }
    });

    it("moves a camera that starts outside the range inside as soon as it is called", () => {
        const tooFar = makeCamera(100);
        const { canvas: c1 } = fakeCanvas();
        attachLimitedOrbit(tooFar, c1, fakeScene().scene, 2, 20);
        expect(tooFar.radius).toBe(20);

        const tooClose = makeCamera(0.5);
        const { canvas: c2 } = fakeCanvas();
        attachLimitedOrbit(tooClose, c2, fakeScene().scene, 2, 20);
        expect(tooClose.radius).toBe(2);
    });

    it("removes listeners and the per-frame hook, and lifts the range, on cleanup", () => {
        const camera = makeCamera(10);
        const { canvas, fire, count } = fakeCanvas();
        const { scene, raw, frame } = fakeScene();
        const detach = attachLimitedOrbit(camera, canvas, scene, 2, 20);

        expect(count()).toBeGreaterThan(0);
        expect(raw._beforeRender.length).toBe(1);

        detach();
        detach(); // idempotent

        expect(count()).toBe(0);
        expect(raw._beforeRender.length).toBe(0);
        expect(camera.lowerRadiusLimit).toBeUndefined();
        expect(camera.upperRadiusLimit).toBeUndefined();

        // With the controls gone, wheel input does nothing and the range no longer applies.
        fire("wheel", { deltaY: -1000 });
        frame();
        expect(camera.radius).toBe(10);
        camera.radius = 500;
        expect(camera.radius).toBe(500);
    });

    it("restores any radius limits the camera already had", () => {
        const camera = makeCamera(10);
        camera.lowerRadiusLimit = 1;
        camera.upperRadiusLimit = 50;
        const { canvas } = fakeCanvas();
        const detach = attachLimitedOrbit(camera, canvas, fakeScene().scene, 2, 20);
        detach();
        expect(camera.lowerRadiusLimit).toBe(1);
        expect(camera.upperRadiusLimit).toBe(50);
    });

    it("rejects an invalid range", () => {
        const { canvas } = fakeCanvas();
        const { scene } = fakeScene();
        expect(() => attachLimitedOrbit(makeCamera(5), canvas, scene, 20, 2)).toThrow(RangeError);
        expect(() => attachLimitedOrbit(makeCamera(5), canvas, scene, 0, 2)).toThrow(RangeError);
        expect(() => attachLimitedOrbit(makeCamera(5), canvas, scene, 1, Number.NaN)).toThrow(RangeError);
    });
});
