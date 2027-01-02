import { describe, expect, it } from "vitest";
import { createWalkthrough } from "./walkthrough";
import type { SceneContext } from "@babylonjs/lite";

type Listener = (e: unknown) => void;

function fakeCanvas() {
    const listeners = new Map<string, Set<Listener>>();
    const canvas = {
        tabIndex: -1,
        hasAttribute: () => true,
        setPointerCapture: () => {},
        releasePointerCapture: () => {},
        addEventListener(type: string, fn: Listener) {
            if (!listeners.has(type)) listeners.set(type, new Set());
            listeners.get(type)!.add(fn);
        },
        removeEventListener(type: string, fn: Listener) {
            listeners.get(type)?.delete(fn);
        },
    };
    const count = () => [...listeners.values()].reduce((n, s) => n + s.size, 0);
    const fire = (type: string, e: unknown) => {
        for (const fn of [...(listeners.get(type) ?? [])]) fn(e);
    };
    return { canvas: canvas as unknown as HTMLCanvasElement, count, fire };
}

function fakeScene() {
    const beforeRender: Array<(ms: number) => void> = [];
    const scene = { _beforeRender: beforeRender, camera: null } as unknown as SceneContext;
    const frame = (ms = 16) => {
        for (const fn of [...beforeRender]) fn(ms);
    };
    return { scene, beforeRender, frame };
}

describe("createWalkthrough", () => {
    it("starts at the given view and sets scene.camera", () => {
        const { canvas } = fakeCanvas();
        const { scene } = fakeScene();
        const w = createWalkthrough(canvas, scene, { x: 0, y: 1, z: -5 }, { x: 0, y: 1, z: 0 });
        expect(scene.camera).toBe(w.camera);
        expect(w.camera.position.z).toBe(-5);
        expect(w.camera.target.z).toBe(0);
    });

    it("after jumpTo, the camera is at the new eye and looks at the new target", () => {
        const { canvas } = fakeCanvas();
        const { scene } = fakeScene();
        const w = createWalkthrough(canvas, scene, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 });
        w.jumpTo({ x: 10, y: 2, z: 3 }, { x: 10, y: 2, z: 13 });
        expect(w.camera.position.x).toBe(10);
        expect(w.camera.position.y).toBe(2);
        expect(w.camera.position.z).toBe(3);
        expect(w.camera.target.x).toBe(10);
        expect(w.camera.target.z).toBe(13);
    });

    it("W after a jump flies toward the new target, and the view does not snap on the first frame", () => {
        const { canvas, fire } = fakeCanvas();
        const { scene, frame } = fakeScene();
        // Start looking along +Z, then jump to look along +X with a vertical tilt.
        const w = createWalkthrough(canvas, scene, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 });
        const eye = { x: 0, y: 0, z: 0 };
        const target = { x: 10, y: 5, z: 0 };
        w.jumpTo(eye, target);

        fire("keydown", { code: "KeyW" });
        frame();
        fire("keyup", { code: "KeyW" });

        const { x, y, z } = w.camera.position;
        // Moved forward along the jump direction only, with no sideways drift.
        const len = Math.hypot(target.x - eye.x, target.y - eye.y, target.z - eye.z);
        const dir = { x: (target.x - eye.x) / len, y: (target.y - eye.y) / len, z: (target.z - eye.z) / len };
        const moved = { x: x - eye.x, y: y - eye.y, z: z - eye.z };
        const along = moved.x * dir.x + moved.y * dir.y + moved.z * dir.z;
        expect(along).toBeGreaterThan(0);
        const sideways = Math.hypot(moved.x - along * dir.x, moved.y - along * dir.y, moved.z - along * dir.z);
        expect(sideways).toBeLessThan(1e-9);

        // Target is now 1 unit ahead along the same direction.
        const t = w.camera.target;
        const tx = t.x - x, ty = t.y - y, tz = t.z - z;
        expect(Math.hypot(tx, ty, tz)).toBeCloseTo(1, 9);
        expect(tx * dir.x + ty * dir.y + tz * dir.z).toBeCloseTo(1, 9);
    });

    it("a small mouse drag turns the view a little from the jumped-to heading", () => {
        const { canvas, fire } = fakeCanvas();
        const { scene, frame } = fakeScene();
        const w = createWalkthrough(canvas, scene, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 });
        w.jumpTo({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 });
        const before = { x: w.camera.target.x, z: w.camera.target.z };

        fire("pointerdown", { button: 0, pointerId: 1, clientX: 100, clientY: 100 });
        fire("pointermove", { pointerId: 1, clientX: 110, clientY: 100 });
        fire("pointerup", { pointerId: 1 });
        frame();

        // Turned, but not far. Angle = 10 / 2000 rad is about 0.005.
        const turned = Math.abs(w.camera.target.x - before.x) + Math.abs(w.camera.target.z - before.z);
        expect(turned).toBeGreaterThan(0);
        expect(Math.abs(w.camera.target.x)).toBeLessThan(0.01);
        // The library puts the target 1 unit ahead once there is motion, so it sits near +1 on z.
        expect(w.camera.target.z).toBeGreaterThan(0.999);
    });

    it("dispose removes the per-frame hook and the canvas listeners", () => {
        const { canvas, count } = fakeCanvas();
        const { scene, beforeRender } = fakeScene();
        const w = createWalkthrough(canvas, scene, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
        expect(beforeRender.length).toBe(1);
        expect(count()).toBeGreaterThan(0);
        w.dispose();
        expect(beforeRender.length).toBe(0);
        expect(count()).toBe(0);
    });

    it("jumpTo after dispose still moves the camera but does not reattach controls", () => {
        const { canvas, count } = fakeCanvas();
        const { scene, beforeRender } = fakeScene();
        const w = createWalkthrough(canvas, scene, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
        w.dispose();
        w.jumpTo({ x: 4, y: 0, z: 0 }, { x: 5, y: 0, z: 0 });
        expect(w.camera.position.x).toBe(4);
        expect(beforeRender.length).toBe(0);
        expect(count()).toBe(0);
    });
});
