import { describe, expect, it } from "vitest";
import type { SceneContext } from "@babylonjs/lite";
import { createWalkthrough } from "./walkthrough.ts";

type Listener = (e: any) => void;

// Minimal canvas: records listeners and tabindex, enough for attachFreeControl.
function fakeCanvas() {
    const listeners = new Map<string, Set<Listener>>();
    const attrs = new Map<string, string>();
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
        hasAttribute(name: string) {
            return attrs.has(name);
        },
        removeAttribute(name: string) {
            attrs.delete(name);
        },
        get tabIndex() {
            return Number(attrs.get("tabindex") ?? -1);
        },
        set tabIndex(v: number) {
            attrs.set("tabindex", String(v));
        },
        fire(type: string, ev: object) {
            for (const fn of [...(listeners.get(type) ?? [])]) fn(ev);
        },
        listenerCount() {
            let n = 0;
            for (const set of listeners.values()) n += set.size;
            return n;
        },
    };
    return { canvas, attrs, listenerCount: () => canvas.listenerCount() };
}

function fakeScene() {
    const scene: any = { _beforeRender: [] as Array<(dt: number) => void>, camera: null };
    const frame = (ms = 16) => {
        for (const fn of [...scene._beforeRender]) fn(ms);
    };
    return { scene: scene as SceneContext, hooks: scene._beforeRender as Array<(dt: number) => void>, frame };
}

const eye = { x: 0, y: 2, z: -10 };
const target = { x: 5, y: 1, z: 3 };

function dirOf(from: { x: number; y: number; z: number }, to: { x: number; y: number; z: number }) {
    const d = { x: to.x - from.x, y: to.y - from.y, z: to.z - from.z };
    const len = Math.hypot(d.x, d.y, d.z);
    return { x: d.x / len, y: d.y / len, z: d.z / len };
}

describe("createWalkthrough", () => {
    it("shows the camera at eye looking at target, and sets scene.camera", () => {
        const { canvas } = fakeCanvas();
        const { scene } = fakeScene();
        const w = createWalkthrough(canvas as any, scene, eye, target);
        expect(scene.camera).toBe(w.camera);
        expect(w.camera.position).toMatchObject(eye);
        const d = dirOf(eye, target);
        const t = w.camera.target;
        const td = dirOf(w.camera.position, t);
        expect(td.x).toBeCloseTo(d.x, 9);
        expect(td.y).toBeCloseTo(d.y, 9);
        expect(td.z).toBeCloseTo(d.z, 9);
        w.dispose();
    });

    it("jumpTo moves to the new eye and target, and W then flies toward the new target", () => {
        const { canvas } = fakeCanvas();
        const { scene, frame } = fakeScene();
        const w = createWalkthrough(canvas as any, scene, eye, target);
        // Run a frame first so the controls have been active on the old view.
        frame();
        const newEye = { x: -4, y: 3, z: 6 };
        const newTarget = { x: 2, y: -1, z: 9 };
        w.jumpTo(newEye, newTarget);
        expect(w.camera.position).toMatchObject(newEye);
        const before = { x: w.camera.position.x, y: w.camera.position.y, z: w.camera.position.z };
        const want = dirOf(newEye, newTarget);

        // Hold W for one frame.
        (canvas as any).fire("keydown", { code: "KeyW", preventDefault() {} });
        frame(16);
        (canvas as any).fire("keyup", { code: "KeyW" });

        const moved = { x: w.camera.position.x - before.x, y: w.camera.position.y - before.y, z: w.camera.position.z - before.z };
        const len = Math.hypot(moved.x, moved.y, moved.z);
        expect(len).toBeGreaterThan(0);
        expect(moved.x / len).toBeCloseTo(want.x, 6);
        expect(moved.y / len).toBeCloseTo(want.y, 6);
        expect(moved.z / len).toBeCloseTo(want.z, 6);
        w.dispose();
    });

    it("a jump during a drag glide does not keep turning the view", () => {
        const { canvas } = fakeCanvas();
        const { scene, frame } = fakeScene();
        const w = createWalkthrough(canvas as any, scene, eye, target);
        (canvas as any).fire("pointerdown", { button: 0, pointerId: 1, clientX: 100, clientY: 100 });
        (canvas as any).fire("pointermove", { pointerId: 1, clientX: 400, clientY: 100 });
        (canvas as any).fire("pointerup", { pointerId: 1 });
        frame();
        frame();
        const newEye = { x: 1, y: 1, z: 1 };
        const newTarget = { x: 1, y: 1, z: 20 };
        w.jumpTo(newEye, newTarget);
        frame();
        frame();
        frame();
        const d = dirOf(w.camera.position, w.camera.target);
        const want = dirOf(newEye, newTarget);
        expect(d.x).toBeCloseTo(want.x, 9);
        expect(d.y).toBeCloseTo(want.y, 9);
        expect(d.z).toBeCloseTo(want.z, 9);
        w.dispose();
    });

    it("a small drag after a jump turns the view only a little", () => {
        const { canvas } = fakeCanvas();
        const { scene, frame } = fakeScene();
        const w = createWalkthrough(canvas as any, scene, eye, target);
        w.jumpTo(eye, target);
        const before = dirOf(w.camera.position, w.camera.target);
        (canvas as any).fire("pointerdown", { button: 0, pointerId: 1, clientX: 100, clientY: 100 });
        (canvas as any).fire("pointermove", { pointerId: 1, clientX: 110, clientY: 100 });
        (canvas as any).fire("pointerup", { pointerId: 1 });
        frame(16);
        const after = dirOf(w.camera.position, w.camera.target);
        const angle = Math.acos(Math.min(1, before.x * after.x + before.y * after.y + before.z * after.z));
        expect(angle).toBeGreaterThan(0.001);
        expect(angle).toBeLessThan(0.2);
        w.dispose();
    });

    it("clamps a straight-up target to a view that is not degenerate", () => {
        const { canvas } = fakeCanvas();
        const { scene } = fakeScene();
        const w = createWalkthrough(canvas as any, scene, eye, target);
        w.jumpTo({ x: 0, y: 0, z: 0 }, { x: 0, y: 10, z: 0 });
        const d = dirOf(w.camera.position, w.camera.target);
        expect(d.y).toBeLessThan(1);
        expect(d.y).toBeGreaterThan(0.99);
        w.dispose();
    });

    it("dispose removes canvas listeners, per-frame hooks, and the tabindex it set", () => {
        const { canvas, attrs, listenerCount } = fakeCanvas();
        const { scene, hooks } = fakeScene();
        expect(attrs.has("tabindex")).toBe(false);
        const w = createWalkthrough(canvas as any, scene, eye, target);
        expect(listenerCount()).toBeGreaterThan(0);
        expect(hooks.length).toBe(1);
        expect(attrs.has("tabindex")).toBe(true);
        w.jumpTo(eye, target);
        w.dispose();
        expect(listenerCount()).toBe(0);
        expect(hooks.length).toBe(0);
        expect(attrs.has("tabindex")).toBe(false);
        // Jumping after dispose must not re-attach anything.
        w.jumpTo(target, eye);
        expect(listenerCount()).toBe(0);
        expect(hooks.length).toBe(0);
        // Idempotent.
        w.dispose();
        expect(listenerCount()).toBe(0);
    });

    it("keeps a canvas tabindex the app already set", () => {
        const { canvas, attrs } = fakeCanvas();
        attrs.set("tabindex", "3");
        const { scene } = fakeScene();
        const w = createWalkthrough(canvas as any, scene, eye, target);
        w.dispose();
        expect(attrs.get("tabindex")).toBe("3");
    });
});
