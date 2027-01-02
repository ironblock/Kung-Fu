import { describe, it, expect } from "vitest";
import { createWalkthrough } from "./walkthrough.js";

type Listener = (e: any) => void;

function fakeCanvas() {
    const listeners = new Map<string, Set<Listener>>();
    const canvas = {
        tabIndex: -1,
        addEventListener(type: string, fn: Listener) {
            if (!listeners.has(type)) listeners.set(type, new Set());
            listeners.get(type)!.add(fn);
        },
        removeEventListener(type: string, fn: Listener) {
            listeners.get(type)?.delete(fn);
        },
        hasAttribute: () => false,
        setPointerCapture() {},
        releasePointerCapture() {},
        emit(type: string, e: any) {
            for (const fn of listeners.get(type) ?? []) fn(e);
        },
        listenerCount() {
            let n = 0;
            for (const s of listeners.values()) n += s.size;
            return n;
        },
    };
    return canvas;
}

function fakeScene() {
    return { camera: null as any, _beforeRender: [] as Array<(ms: number) => void> };
}

function frame(scene: ReturnType<typeof fakeScene>, ms = 16) {
    for (const fn of [...scene._beforeRender]) fn(ms);
}

describe("createWalkthrough", () => {
    it("starts at the eye looking at the target and is scene.camera", () => {
        const canvas = fakeCanvas();
        const scene = fakeScene();
        const w = createWalkthrough(canvas as any, scene as any, { x: 1, y: 2, z: 3 }, { x: 1, y: 2, z: 13 });
        expect(scene.camera).toBe(w.camera);
        expect(w.camera.position.x).toBeCloseTo(1);
        expect(w.camera.position.z).toBeCloseTo(3);
        expect(w.camera.target.z).toBeCloseTo(13);
    });

    it("after jumpTo, W flies toward the new target", () => {
        const canvas = fakeCanvas();
        const scene = fakeScene();
        const w = createWalkthrough(canvas as any, scene as any, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 });
        w.jumpTo({ x: 0, y: 0, z: 0 }, { x: 10, y: 0, z: 10 }); // diagonal, yaw = pi/4

        canvas.emit("keydown", { code: "KeyW" });
        frame(scene);
        canvas.emit("keyup", { code: "KeyW" });
        frame(scene);

        const p = w.camera.position;
        expect(p.x).toBeGreaterThan(0);
        expect(p.z).toBeGreaterThan(0);
        expect(p.x).toBeCloseTo(p.z, 6); // moved along (1,0,1)
        expect(w.camera.target.x - p.x).toBeCloseTo(w.camera.target.z - p.z, 6);
    });

    it("after jumpTo, the target stays at the requested view until the viewer moves", () => {
        const canvas = fakeCanvas();
        const scene = fakeScene();
        const w = createWalkthrough(canvas as any, scene as any, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 });
        w.jumpTo({ x: 4, y: 5, z: 6 }, { x: 4, y: 5, z: -20 }); // look back along -Z
        frame(scene);
        expect(w.camera.position.x).toBeCloseTo(4);
        expect(w.camera.position.y).toBeCloseTo(5);
        expect(w.camera.position.z).toBeCloseTo(6);
        expect(w.camera.target.z).toBeCloseTo(-20);
    });

    it("leftover inertia from the previous view does not move the camera after a jump", () => {
        const canvas = fakeCanvas();
        const scene = fakeScene();
        const w = createWalkthrough(canvas as any, scene as any, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 });
        canvas.emit("keydown", { code: "KeyW" });
        frame(scene);
        canvas.emit("keyup", { code: "KeyW" });
        frame(scene, 16);
        w.jumpTo({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 });
        const before = { x: w.camera.position.x, y: w.camera.position.y, z: w.camera.position.z };
        for (let i = 0; i < 200; i++) frame(scene);
        expect(w.camera.position.x).toBeCloseTo(before.x);
        expect(w.camera.position.y).toBeCloseTo(before.y);
        expect(w.camera.position.z).toBeCloseTo(before.z);
    });

    it("dispose removes canvas listeners and the per-frame hook", () => {
        const canvas = fakeCanvas();
        const scene = fakeScene();
        const w = createWalkthrough(canvas as any, scene as any, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 });
        expect(canvas.listenerCount()).toBeGreaterThan(0);
        expect(scene._beforeRender.length).toBe(1);
        w.dispose();
        expect(canvas.listenerCount()).toBe(0);
        expect(scene._beforeRender.length).toBe(0);
        w.dispose(); // idempotent
        w.jumpTo({ x: 1, y: 1, z: 1 }, { x: 1, y: 1, z: 2 }); // no-op after dispose
        expect(canvas.listenerCount()).toBe(0);
        expect(scene._beforeRender.length).toBe(0);
    });
});
