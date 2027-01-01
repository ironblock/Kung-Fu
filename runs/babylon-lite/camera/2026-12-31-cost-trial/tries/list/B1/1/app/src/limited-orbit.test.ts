import { describe, it, expect } from "vitest";
import { createArcRotateCamera } from "@babylonjs/lite";
import type { SceneContext } from "@babylonjs/lite";
import { attachLimitedOrbit } from "./limited-orbit.js";

type Handler = (e: any) => void;

/** Minimal canvas: records listeners and can dispatch events to them. */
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
    const dispatch = (type: string, e: any) => {
        for (const h of [...(listeners.get(type) ?? [])]) h({ preventDefault() {}, ...e });
    };
    const count = () => [...listeners.values()].reduce((n, s) => n + s.size, 0);
    return { canvas: canvas as unknown as HTMLCanvasElement, dispatch, count };
}

function fakeScene() {
    const scene = { _beforeRender: [] as Array<() => void> };
    const frame = () => {
        for (const f of [...scene._beforeRender]) f();
    };
    return { scene: scene as unknown as SceneContext, raw: scene, frame };
}

describe("attachLimitedOrbit", () => {
    it("moves a camera that starts too far out to the maximum on attach", () => {
        const cam = createArcRotateCamera(0, 1, 100, { x: 0, y: 0, z: 0 });
        const { canvas } = fakeCanvas();
        const { scene } = fakeScene();
        const detach = attachLimitedOrbit(cam, canvas, scene, 2, 10);
        expect(cam.radius).toBe(10);
        detach();
    });

    it("moves a camera that starts too close in to the minimum on attach", () => {
        const cam = createArcRotateCamera(0, 1, 0.5, { x: 0, y: 0, z: 0 });
        const { canvas } = fakeCanvas();
        const { scene } = fakeScene();
        const detach = attachLimitedOrbit(cam, canvas, scene, 2, 10);
        expect(cam.radius).toBe(2);
        detach();
    });

    it("keeps the radius in range on every frame under extreme wheel input", () => {
        const cam = createArcRotateCamera(0, 1, 5, { x: 0, y: 0, z: 0 });
        const { canvas, dispatch } = fakeCanvas();
        const { scene, frame } = fakeScene();
        const detach = attachLimitedOrbit(cam, canvas, scene, 2, 10);
        const deltas = [1e5, 1e5, -1e5, -1e5, 5e4, -3e4, 1e9, -1e9, 0.5, -0.5];
        for (let i = 0; i < 300; i++) {
            dispatch("wheel", { deltaY: deltas[i % deltas.length] });
            frame();
            expect(Number.isNaN(cam.radius)).toBe(false);
            expect(cam.radius).toBeGreaterThanOrEqual(2);
            expect(cam.radius).toBeLessThanOrEqual(10);
        }
        detach();
    });

    it("keeps the radius finite when opposite huge wheel deltas land in one frame", () => {
        const cam = createArcRotateCamera(0, 1, 5, { x: 0, y: 0, z: 0 });
        const { canvas, dispatch } = fakeCanvas();
        const { scene, frame } = fakeScene();
        const detach = attachLimitedOrbit(cam, canvas, scene, 2, 10);
        dispatch("wheel", { deltaY: 1e308 });
        dispatch("wheel", { deltaY: -1e308 });
        frame();
        expect(Number.isNaN(cam.radius)).toBe(false);
        expect(cam.radius).toBeGreaterThanOrEqual(2);
        expect(cam.radius).toBeLessThanOrEqual(10);
        frame();
        expect(cam.radius).toBeGreaterThanOrEqual(2);
        expect(cam.radius).toBeLessThanOrEqual(10);
        detach();
    });

    it("keeps the radius in range during a pinch", () => {
        const cam = createArcRotateCamera(0, 1, 5, { x: 0, y: 0, z: 0 });
        const { canvas, dispatch } = fakeCanvas();
        const { scene, frame } = fakeScene();
        const detach = attachLimitedOrbit(cam, canvas, scene, 2, 10);
        const t = (id: number, x: number, y: number) => ({ identifier: id, clientX: x, clientY: y });
        dispatch("touchstart", { changedTouches: [t(1, 100, 100), t(2, 110, 100)] });
        for (const gap of [1000, 1, 5000, 0.001, 300]) {
            dispatch("touchmove", { changedTouches: [t(1, 100, 100), t(2, 100 + gap, 100)] });
            expect(cam.radius).toBeGreaterThanOrEqual(2);
            expect(cam.radius).toBeLessThanOrEqual(10);
            frame();
            expect(cam.radius).toBeGreaterThanOrEqual(2);
            expect(cam.radius).toBeLessThanOrEqual(10);
        }
        detach();
    });

    it("leaves no canvas listeners and no frame hooks after detach", () => {
        const cam = createArcRotateCamera(0, 1, 5, { x: 0, y: 0, z: 0 });
        const { canvas, dispatch, count } = fakeCanvas();
        const { scene, raw, frame } = fakeScene();
        const before = count();
        const detach = attachLimitedOrbit(cam, canvas, scene, 2, 10);
        expect(count()).toBeGreaterThan(before);
        expect(raw._beforeRender.length).toBe(2);
        detach();
        expect(count()).toBe(before);
        expect(raw._beforeRender.length).toBe(0);
        // A later wheel must do nothing at all.
        const r = cam.radius;
        dispatch("wheel", { deltaY: 500 });
        frame();
        expect(cam.radius).toBe(r);
        // Limit fields are restored and radius is free again.
        expect(cam.lowerRadiusLimit).toBeUndefined();
        expect(cam.upperRadiusLimit).toBeUndefined();
        cam.radius = 50;
        expect(cam.radius).toBe(50);
    });

    it("detach is safe to call twice", () => {
        const cam = createArcRotateCamera(0, 1, 5, { x: 0, y: 0, z: 0 });
        const { canvas, count } = fakeCanvas();
        const { scene, raw } = fakeScene();
        const before = count();
        const detach = attachLimitedOrbit(cam, canvas, scene, 2, 10);
        detach();
        detach();
        expect(count()).toBe(before);
        expect(raw._beforeRender.length).toBe(0);
    });

    it("rejects an invalid range", () => {
        const cam = createArcRotateCamera(0, 1, 5, { x: 0, y: 0, z: 0 });
        const { canvas } = fakeCanvas();
        const { scene } = fakeScene();
        expect(() => attachLimitedOrbit(cam, canvas, scene, 10, 2)).toThrow(RangeError);
        expect(() => attachLimitedOrbit(cam, canvas, scene, 0, 2)).toThrow(RangeError);
        expect(() => attachLimitedOrbit(cam, canvas, scene, 1, Infinity)).toThrow(RangeError);
    });
});
