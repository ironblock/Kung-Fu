import { describe, expect, it } from "vitest";
import { createWalkthrough } from "./walkthrough.ts";

function fakeCanvas() {
    const listeners = new Map<string, Set<(e: any) => void>>();
    const canvas: any = {
        tabIndex: -1,
        hasAttribute: () => true,
        setPointerCapture() {},
        releasePointerCapture() {},
        addEventListener(type: string, fn: (e: any) => void) {
            if (!listeners.has(type)) listeners.set(type, new Set());
            listeners.get(type)!.add(fn);
        },
        removeEventListener(type: string, fn: (e: any) => void) {
            listeners.get(type)?.delete(fn);
        },
        fire(type: string, e: any) {
            for (const fn of [...(listeners.get(type) ?? [])]) fn(e);
        },
        count: () => [...listeners.values()].reduce((n, s) => n + s.size, 0),
    };
    return canvas;
}

function fakeScene() {
    return { _beforeRender: [] as Array<(dt: number) => void>, camera: null as any };
}

const frame = (scene: ReturnType<typeof fakeScene>, n = 1) => {
    for (let i = 0; i < n; i++) for (const fn of [...scene._beforeRender]) fn(16);
};

describe("createWalkthrough", () => {
    it("starts at eye looking at target and is scene.camera", () => {
        const canvas = fakeCanvas();
        const scene = fakeScene();
        const w = createWalkthrough(canvas, scene as any, { x: 0, y: 2, z: -10 }, { x: 0, y: 2, z: 0 });
        expect(scene.camera).toBe(w.camera);
        expect(w.camera.position).toMatchObject({ x: 0, y: 2, z: -10 });
        expect(w.camera.target).toMatchObject({ x: 0, y: 2, z: 0 });
        w.dispose();
    });

    it("W flies toward the target after a jump", () => {
        const canvas = fakeCanvas();
        const scene = fakeScene();
        const w = createWalkthrough(canvas, scene as any, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
        w.jumpTo({ x: 5, y: 1, z: -3 }, { x: 5, y: 1, z: 7 }); // target is due +z from eye
        canvas.fire("keydown", { code: "KeyW" });
        frame(scene, 5);
        canvas.fire("keyup", { code: "KeyW" });
        const p = w.camera.position;
        expect(Math.abs(p.x - 5)).toBeLessThan(1e-6);
        expect(Math.abs(p.y - 1)).toBeLessThan(1e-6);
        expect(p.z).toBeGreaterThan(-3);
        w.dispose();
    });

    it("a jump clears residual inertia so the eye lands exactly", () => {
        const canvas = fakeCanvas();
        const scene = fakeScene();
        const w = createWalkthrough(canvas, scene as any, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
        canvas.fire("keydown", { code: "KeyW" });
        frame(scene, 10);
        canvas.fire("keyup", { code: "KeyW" });
        w.jumpTo({ x: 1, y: 2, z: 3 }, { x: 1, y: 2, z: 4 });
        const yawBefore = w.camera.target.x;
        frame(scene, 60);
        expect(w.camera.position).toMatchObject({ x: 1, y: 2, z: 3 });
        expect(w.camera.target.x).toBeCloseTo(yawBefore, 9);
        w.dispose();
    });

    it("a small drag turns the view from the jumped-to heading", () => {
        const canvas = fakeCanvas();
        const scene = fakeScene();
        const w = createWalkthrough(canvas, scene as any, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
        w.jumpTo({ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }); // looking +x
        canvas.fire("pointerdown", { button: 0, clientX: 100, clientY: 100, pointerId: 1 });
        canvas.fire("pointermove", { clientX: 110, clientY: 100 });
        canvas.fire("pointerup", { pointerId: 1 });
        frame(scene, 1);
        const t = w.camera.target;
        // still looking mostly +x, but turned a little (not snapped back to +z)
        expect(t.x).toBeGreaterThan(0.9);
        expect(Math.abs(t.z)).toBeGreaterThan(1e-4);
        expect(Math.abs(t.z)).toBeLessThan(0.1);
        w.dispose();
    });

    it("dispose removes canvas listeners and the per-frame hook, and stays removed after jumpTo", () => {
        const canvas = fakeCanvas();
        const scene = fakeScene();
        const w = createWalkthrough(canvas, scene as any, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
        expect(canvas.count()).toBeGreaterThan(0);
        expect(scene._beforeRender.length).toBe(1);
        w.dispose();
        expect(canvas.count()).toBe(0);
        expect(scene._beforeRender.length).toBe(0);
        w.jumpTo({ x: 9, y: 9, z: 9 }, { x: 9, y: 9, z: 10 });
        expect(canvas.count()).toBe(0);
        expect(scene._beforeRender.length).toBe(0);
        expect(w.camera.position).toMatchObject({ x: 9, y: 9, z: 9 });
    });

    it("jumping repeatedly leaves exactly one set of controls attached", () => {
        const canvas = fakeCanvas();
        const scene = fakeScene();
        const w = createWalkthrough(canvas, scene as any, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
        for (let i = 0; i < 5; i++) w.jumpTo({ x: i, y: 0, z: 0 }, { x: i, y: 0, z: 1 });
        expect(scene._beforeRender.length).toBe(1);
        const total = canvas.count();
        w.dispose();
        expect(total).toBe(6); // six canvas listeners in one attached set
        expect(canvas.count()).toBe(0);
    });
});
