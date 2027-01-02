import { describe, expect, it } from "vitest";
import { createArcRotateCamera } from "@babylonjs/lite";
import type { SceneContext } from "@babylonjs/lite";
import { attachLimitedOrbit } from "./limited-orbit";

type Listener = (event: any) => void;

function fakeCanvas() {
    const listeners = new Map<string, Set<Listener>>();
    const canvas = {
        addEventListener(type: string, fn: Listener) {
            if (!listeners.has(type)) listeners.set(type, new Set());
            listeners.get(type)!.add(fn);
        },
        removeEventListener(type: string, fn: Listener) {
            listeners.get(type)?.delete(fn);
        },
        setPointerCapture() {},
        releasePointerCapture() {},
        getBoundingClientRect() {
            return { left: 0, top: 0, width: 800, height: 600, right: 800, bottom: 600, x: 0, y: 0 };
        },
        style: {},
        clientWidth: 800,
        clientHeight: 600,
    };
    const count = () => [...listeners.values()].reduce((n, s) => n + s.size, 0);
    const fire = (type: string, event: any) => {
        for (const fn of [...(listeners.get(type) ?? [])]) fn({ preventDefault() {}, stopPropagation() {}, ...event });
    };
    return { canvas: canvas as unknown as HTMLCanvasElement, count, fire };
}

function fakeScene() {
    return { _beforeRender: [] as Array<(dt: number) => void> } as unknown as SceneContext & {
        _beforeRender: Array<(dt: number) => void>;
    };
}

function camera(radius: number) {
    return createArcRotateCamera(0.5, 1.0, radius, [0, 0, 0] as any);
}

describe("attachLimitedOrbit", () => {
    it("clamps an out-of-range camera as soon as it is attached", () => {
        const cam = camera(100);
        const { canvas } = fakeCanvas();
        const detach = attachLimitedOrbit(cam, canvas, fakeScene(), 2, 10);
        expect(cam.radius).toBe(10);
        cam.radius = 0.1;
        expect(cam.radius).toBe(2);
        detach();
    });

    it("keeps the radius in range under wheel zoom and inertia", () => {
        const cam = camera(5);
        const { canvas, fire } = fakeCanvas();
        const scene = fakeScene();
        const detach = attachLimitedOrbit(cam, canvas, scene, 2, 10);
        for (let i = 0; i < 500; i++) {
            fire("wheel", { deltaY: i % 2 ? 2000 : -2000, deltaMode: 0, clientX: 400, clientY: 300 });
            for (const hook of [...scene._beforeRender]) hook(16);
            expect(cam.radius).toBeGreaterThanOrEqual(2);
            expect(cam.radius).toBeLessThanOrEqual(10);
        }
        detach();
    });

    it("removes listeners and the per-frame hook, and restores prior limits", () => {
        const cam = camera(5);
        cam.lowerRadiusLimit = 1;
        cam.upperRadiusLimit = 50;
        const { canvas, count } = fakeCanvas();
        const scene = fakeScene();
        const detach = attachLimitedOrbit(cam, canvas, scene, 2, 10);
        expect(count()).toBeGreaterThan(0);
        expect(scene._beforeRender.length).toBeGreaterThan(0);

        detach();
        expect(count()).toBe(0);
        expect(scene._beforeRender.length).toBe(0);
        expect(cam.lowerRadiusLimit).toBe(1);
        expect(cam.upperRadiusLimit).toBe(50);

        cam.radius = 100;
        expect(cam.radius).toBe(100);
    });

    it("clears limits it set when none existed before", () => {
        const cam = camera(5);
        const { canvas } = fakeCanvas();
        const detach = attachLimitedOrbit(cam, canvas, fakeScene(), 2, 10);
        detach();
        expect(cam.lowerRadiusLimit).toBeUndefined();
        expect(cam.upperRadiusLimit).toBeUndefined();
    });

    it("rejects invalid ranges", () => {
        const { canvas } = fakeCanvas();
        expect(() => attachLimitedOrbit(camera(5), canvas, fakeScene(), 10, 2)).toThrow(RangeError);
        expect(() => attachLimitedOrbit(camera(5), canvas, fakeScene(), -1, 2)).toThrow(RangeError);
    });
});
