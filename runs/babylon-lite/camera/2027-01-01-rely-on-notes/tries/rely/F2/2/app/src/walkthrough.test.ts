import { describe, expect, it } from "vitest";
import type { SceneContext } from "@babylonjs/lite";
import { createWalkthrough } from "./walkthrough";

type Handler = (e: any) => void;

function fakeCanvas() {
    const listeners = new Map<string, Set<Handler>>();
    return {
        tabIndex: -1,
        addEventListener(type: string, fn: Handler) {
            if (!listeners.has(type)) listeners.set(type, new Set());
            listeners.get(type)!.add(fn);
        },
        removeEventListener(type: string, fn: Handler) {
            listeners.get(type)?.delete(fn);
        },
        hasAttribute: () => false,
        setPointerCapture() {},
        releasePointerCapture() {},
        fire(type: string, e: unknown) {
            for (const fn of listeners.get(type) ?? []) fn(e);
        },
        listenerCount(): number {
            let n = 0;
            for (const s of listeners.values()) n += s.size;
            return n;
        },
    };
}

function fakeScene() {
    return { camera: null as unknown, _beforeRender: [] as Array<(ms: number) => void> };
}

function frames(scene: ReturnType<typeof fakeScene>, n: number) {
    for (let i = 0; i < n; i++) for (const fn of [...scene._beforeRender]) fn(16);
}

describe("createWalkthrough", () => {
    it("shows the camera at eye looking at target and sets scene.camera", () => {
        const canvas = fakeCanvas();
        const scene = fakeScene();
        const w = createWalkthrough(canvas as unknown as HTMLCanvasElement, scene as unknown as SceneContext,
            { x: 1, y: 2, z: 3 }, { x: 1, y: 2, z: 13 });
        expect(scene.camera).toBe(w.camera);
        expect(w.camera.position).toMatchObject({ x: 1, y: 2, z: 3 });
        expect(w.camera.target).toMatchObject({ x: 1, y: 2, z: 13 });
        w.dispose();
    });

    it("jumpTo moves the viewer and W flies toward the new target", () => {
        const canvas = fakeCanvas();
        const scene = fakeScene();
        const w = createWalkthrough(canvas as unknown as HTMLCanvasElement, scene as unknown as SceneContext,
            { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 });
        const eye = { x: 5, y: 2, z: -3 };
        const target = { x: 8, y: 4, z: 1 };
        w.jumpTo(eye, target);
        expect(w.camera.position).toMatchObject(eye);
        expect(w.camera.target).toMatchObject(target);

        canvas.fire("keydown", { code: "KeyW" });
        frames(scene, 10);
        canvas.fire("keyup", { code: "KeyW" });

        const moved = { x: w.camera.position.x - eye.x, y: w.camera.position.y - eye.y, z: w.camera.position.z - eye.z };
        const dir = { x: target.x - eye.x, y: target.y - eye.y, z: target.z - eye.z };
        const len = Math.hypot(moved.x, moved.y, moved.z);
        const dlen = Math.hypot(dir.x, dir.y, dir.z);
        expect(len).toBeGreaterThan(0);
        // Parallel (cross product ~ 0) and in the same direction (dot > 0).
        const cross = [
            moved.y * dir.z - moved.z * dir.y,
            moved.z * dir.x - moved.x * dir.z,
            moved.x * dir.y - moved.y * dir.x,
        ];
        expect(Math.hypot(...cross) / (len * dlen)).toBeLessThan(1e-6);
        expect((moved.x * dir.x + moved.y * dir.y + moved.z * dir.z) / (len * dlen)).toBeGreaterThan(0.999999);
        w.dispose();
    });

    it("after a jump, a small drag turns the view only a little", () => {
        const canvas = fakeCanvas();
        const scene = fakeScene();
        const w = createWalkthrough(canvas as unknown as HTMLCanvasElement, scene as unknown as SceneContext,
            { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 });
        w.jumpTo({ x: 5, y: 2, z: -3 }, { x: 8, y: 4, z: 1 });
        const before = { x: w.camera.target.x - w.camera.position.x, y: w.camera.target.y - w.camera.position.y, z: w.camera.target.z - w.camera.position.z };

        canvas.fire("pointerdown", { button: 0, pointerId: 1, clientX: 100, clientY: 100 });
        canvas.fire("pointermove", { pointerId: 1, clientX: 110, clientY: 100 });
        canvas.fire("pointerup", { pointerId: 1 });
        frames(scene, 1);

        const after = { x: w.camera.target.x - w.camera.position.x, y: w.camera.target.y - w.camera.position.y, z: w.camera.target.z - w.camera.position.z };
        const dot = before.x * after.x + before.y * after.y + before.z * after.z;
        const angle = Math.acos(dot / (Math.hypot(before.x, before.y, before.z) * Math.hypot(after.x, after.y, after.z)));
        expect(angle).toBeGreaterThan(0);
        expect(angle).toBeLessThan(0.01);
        w.dispose();
    });

    it("dispose removes the canvas listeners and the per-frame hook", () => {
        const canvas = fakeCanvas();
        const scene = fakeScene();
        const w = createWalkthrough(canvas as unknown as HTMLCanvasElement, scene as unknown as SceneContext,
            { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 });
        expect(canvas.listenerCount()).toBeGreaterThan(0);
        expect(scene._beforeRender.length).toBe(1);
        w.dispose();
        expect(canvas.listenerCount()).toBe(0);
        expect(scene._beforeRender.length).toBe(0);
    });
});
