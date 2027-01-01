import { describe, expect, it } from "vitest";
import { createArcRotateCamera } from "@babylonjs/lite";
import type { SceneContext } from "@babylonjs/lite";
import { attachLimitedOrbit } from "./limited-orbit";

type Hook = () => void;

/** Minimal stand-in for a canvas: an EventTarget plus the pointer-capture API. */
function makeCanvas() {
    const target = new EventTarget();
    const added: string[] = [];
    const removed: string[] = [];
    const canvas = Object.assign(target, {
        setPointerCapture: () => {},
        releasePointerCapture: () => {},
    });
    const origAdd = target.addEventListener.bind(target);
    const origRemove = target.removeEventListener.bind(target);
    canvas.addEventListener = (type: string, listener: any, options?: any) => {
        added.push(type);
        origAdd(type, listener, options);
    };
    canvas.removeEventListener = (type: string, listener: any, options?: any) => {
        removed.push(type);
        origRemove(type, listener, options);
    };
    return { canvas: canvas as unknown as HTMLCanvasElement, target, added, removed };
}

function makeScene() {
    const scene = { _beforeRender: [] as Hook[] };
    return { scene: scene as unknown as SceneContext, hooks: scene._beforeRender };
}

function wheel(target: EventTarget, deltaY: number) {
    const e = new Event("wheel", { cancelable: true }) as Event & { deltaY: number };
    e.deltaY = deltaY;
    target.dispatchEvent(e);
}

function touches(target: EventTarget, type: string, points: { id: number; x: number; y: number }[]) {
    const e = new Event(type, { cancelable: true }) as Event & { changedTouches: unknown[] };
    e.changedTouches = points.map((p) => ({ identifier: p.id, clientX: p.x, clientY: p.y }));
    target.dispatchEvent(e);
}

function frame(hooks: Hook[]) {
    for (const hook of [...hooks]) hook();
}

describe("attachLimitedOrbit", () => {
    it("moves a camera that starts too far out inside the range immediately", () => {
        const { canvas } = makeCanvas();
        const { scene } = makeScene();
        const camera = createArcRotateCamera(0, 1, 100, { x: 0, y: 0, z: 0 });
        attachLimitedOrbit(camera, canvas, scene, 1, 10);
        expect(camera.radius).toBe(10);
    });

    it("moves a camera that starts too close inside the range immediately", () => {
        const { canvas } = makeCanvas();
        const { scene } = makeScene();
        const camera = createArcRotateCamera(0, 1, 0.1, { x: 0, y: 0, z: 0 });
        attachLimitedOrbit(camera, canvas, scene, 1, 10);
        expect(camera.radius).toBe(1);
    });

    it("keeps the radius in range under extreme wheel zoom, and zoom still works", () => {
        const { canvas, target } = makeCanvas();
        const { scene, hooks } = makeScene();
        const camera = createArcRotateCamera(0, 1, 5, { x: 0, y: 0, z: 0 });
        attachLimitedOrbit(camera, canvas, scene, 1, 10);

        // Zoom out hard, then in hard, checking every frame.
        for (const delta of [1e6, 1e6, 1e6, -1e6, -1e6, -1e6]) {
            wheel(target, delta);
            for (let i = 0; i < 5; i++) {
                frame(hooks);
                expect(camera.radius).toBeGreaterThanOrEqual(1);
                expect(camera.radius).toBeLessThanOrEqual(10);
            }
        }

        // Ordinary zoom in must actually reduce the radius.
        camera.radius = 5;
        wheel(target, -120);
        for (let i = 0; i < 120; i++) frame(hooks);
        expect(camera.radius).toBeLessThan(5);
        expect(camera.radius).toBeGreaterThanOrEqual(1);
    });

    it("keeps the radius in range during pinch zoom", () => {
        const { canvas, target } = makeCanvas();
        const { scene, hooks } = makeScene();
        const camera = createArcRotateCamera(0, 1, 5, { x: 0, y: 0, z: 0 });
        attachLimitedOrbit(camera, canvas, scene, 1, 10);

        touches(target, "touchstart", [
            { id: 1, x: 100, y: 100 },
            { id: 2, x: 110, y: 100 },
        ]);
        // Spread fingers far apart (zoom in hard), then pinch together (zoom out hard).
        for (const gap of [2000, 1, 5000, 0.5, 20]) {
            touches(target, "touchmove", [
                { id: 1, x: 100, y: 100 },
                { id: 2, x: 100 + gap, y: 100 },
            ]);
            frame(hooks);
            expect(camera.radius).toBeGreaterThanOrEqual(1);
            expect(camera.radius).toBeLessThanOrEqual(10);
        }
    });

    it("removes every canvas listener and per-frame hook on cleanup", () => {
        const { canvas, target, added, removed } = makeCanvas();
        const { scene, hooks } = makeScene();
        const camera = createArcRotateCamera(0, 1, 5, { x: 0, y: 0, z: 0 });
        const detach = attachLimitedOrbit(camera, canvas, scene, 1, 10);

        expect(hooks.length).toBe(1);
        expect(added.length).toBeGreaterThan(0);

        detach();
        detach(); // idempotent

        expect(hooks.length).toBe(0);
        expect([...removed].sort()).toEqual([...added].sort());

        // After cleanup, wheel input neither zooms nor is clamped.
        const before = camera.radius;
        wheel(target, -1e6);
        frame(hooks);
        expect(camera.radius).toBe(before);
        camera.radius = 50;
        expect(camera.radius).toBe(50);
    });

    it("rejects invalid distance ranges", () => {
        const { canvas } = makeCanvas();
        const { scene } = makeScene();
        const camera = createArcRotateCamera(0, 1, 5, { x: 0, y: 0, z: 0 });
        expect(() => attachLimitedOrbit(camera, canvas, scene, 0, 10)).toThrow(RangeError);
        expect(() => attachLimitedOrbit(camera, canvas, scene, 10, 1)).toThrow(RangeError);
        expect(() => attachLimitedOrbit(camera, canvas, scene, 1, Number.NaN)).toThrow(RangeError);
    });
});
