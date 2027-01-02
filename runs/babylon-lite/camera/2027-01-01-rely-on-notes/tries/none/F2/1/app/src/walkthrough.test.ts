import { describe, expect, it } from "vitest";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";
import { createWalkthrough } from "./walkthrough";

type Listener = (e: any) => void;

function makeCanvas() {
    const listeners = new Map<string, Set<Listener>>();
    const attrs = new Map<string, string>();
    let added = 0;
    let removed = 0;
    const canvas = {
        addEventListener(type: string, fn: Listener) {
            added++;
            if (!listeners.has(type)) listeners.set(type, new Set());
            listeners.get(type)!.add(fn);
        },
        removeEventListener(type: string, fn: Listener) {
            removed++;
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
        set tabIndex(v: number) {
            attrs.set("tabindex", String(v));
        },
        get tabIndex() {
            return Number(attrs.get("tabindex") ?? -1);
        },
    };
    const count = () => [...listeners.values()].reduce((n, s) => n + s.size, 0);
    const fire = (type: string, e: any) => {
        for (const fn of [...(listeners.get(type) ?? [])]) fn(e);
    };
    return {
        canvas: canvas as unknown as HTMLCanvasElement,
        raw: canvas,
        count,
        counts: () => ({ added, removed }),
        fire,
        attrs,
    };
}

function makeScene() {
    const beforeRender: Array<(ms: number) => void> = [];
    const scene = { _beforeRender: beforeRender, camera: null } as unknown as SceneContext;
    const frame = (ms = 16) => {
        for (const fn of [...beforeRender]) fn(ms);
    };
    return { scene, beforeRender, frame };
}

const near = (a: number, b: number, eps = 1e-6) => expect(Math.abs(a - b)).toBeLessThan(eps);

describe("createWalkthrough", () => {
    it("starts at eye looking at target and is scene.camera", () => {
        const c = makeCanvas();
        const s = makeScene();
        const w = createWalkthrough(c.canvas, s.scene, { x: 1, y: 2, z: 3 }, { x: 4, y: 2, z: 7 });
        expect(s.scene.camera).toBe(w.camera);
        expect(w.camera.position.x).toBe(1);
        expect(w.camera.position.y).toBe(2);
        expect(w.camera.position.z).toBe(3);
        expect(w.camera.target.x).toBe(4);
        expect(w.camera.target.z).toBe(7);
        w.dispose();
    });

    it("jumpTo sets eye and target exactly", () => {
        const c = makeCanvas();
        const s = makeScene();
        const w = createWalkthrough(c.canvas, s.scene, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
        w.jumpTo({ x: 10, y: 5, z: -3 }, { x: 10, y: 1, z: 20 });
        expect(w.camera.position.x).toBe(10);
        expect(w.camera.position.y).toBe(5);
        expect(w.camera.position.z).toBe(-3);
        expect(w.camera.target.x).toBe(10);
        expect(w.camera.target.y).toBe(1);
        expect(w.camera.target.z).toBe(20);
        w.dispose();
    });

    it("after jumpTo, W flies toward the new target, including vertical pitch", () => {
        const c = makeCanvas();
        const s = makeScene();
        const w = createWalkthrough(c.canvas, s.scene, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
        const eye = { x: -2, y: 1, z: 0 };
        const tgt = { x: 2, y: 4, z: 6 };
        w.jumpTo(eye, tgt);

        c.fire("keydown", { code: "KeyW" });
        s.frame();
        c.fire("keyup", { code: "KeyW" });

        const p = w.camera.position;
        const dx = p.x - eye.x, dy = p.y - eye.y, dz = p.z - eye.z;
        const len = Math.hypot(dx, dy, dz);
        expect(len).toBeGreaterThan(0);
        const want = { x: tgt.x - eye.x, y: tgt.y - eye.y, z: tgt.z - eye.z };
        const wl = Math.hypot(want.x, want.y, want.z);
        // Moved along the jump direction.
        near(dx / len, want.x / wl, 1e-5);
        near(dy / len, want.y / wl, 1e-5);
        near(dz / len, want.z / wl, 1e-5);
        // Target still sits in front of the eye along the same heading.
        const fx = w.camera.target.x - p.x, fy = w.camera.target.y - p.y, fz = w.camera.target.z - p.z;
        const fl = Math.hypot(fx, fy, fz);
        near(fx / fl, want.x / wl, 1e-5);
        near(fy / fl, want.y / wl, 1e-5);
        near(fz / fl, want.z / wl, 1e-5);
        w.dispose();
    });

    it("after jumpTo, a small mouse drag turns the view a little", () => {
        const c = makeCanvas();
        const s = makeScene();
        const w = createWalkthrough(c.canvas, s.scene, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
        w.jumpTo({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 });
        const before = { x: w.camera.target.x, y: w.camera.target.y, z: w.camera.target.z };

        c.fire("pointerdown", { button: 0, pointerId: 1, clientX: 100, clientY: 100 });
        c.fire("pointermove", { pointerId: 1, clientX: 120, clientY: 100 });
        c.fire("pointerup", { pointerId: 1 });
        s.frame();

        // Eye has not moved, target has swung sideways but still ahead and at roughly the same distance.
        expect(w.camera.position.x).toBe(0);
        expect(w.camera.position.z).toBe(0);
        const moved = Math.hypot(w.camera.target.x - before.x, w.camera.target.z - before.z);
        expect(moved).toBeGreaterThan(1e-3);
        expect(moved).toBeLessThan(1);
        near(Math.hypot(w.camera.target.x, w.camera.target.z), 10, 1e-4);
        w.dispose();
    });

    it("jumpTo clears inertia from the previous flight", () => {
        const c = makeCanvas();
        const s = makeScene();
        const w = createWalkthrough(c.canvas, s.scene, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
        c.fire("keydown", { code: "KeyW" });
        s.frame();
        c.fire("keyup", { code: "KeyW" });
        w.jumpTo({ x: 7, y: 0, z: 7 }, { x: 7, y: 0, z: 8 });
        s.frame();
        s.frame();
        expect(w.camera.position.x).toBe(7);
        expect(w.camera.position.z).toBe(7);
        w.dispose();
    });

    it("dispose removes canvas listeners and the per-frame hook", () => {
        const c = makeCanvas();
        const s = makeScene();
        const w = createWalkthrough(c.canvas, s.scene, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
        expect(c.count()).toBeGreaterThan(0);
        expect(s.beforeRender.length).toBe(1);
        w.dispose();
        expect(c.count()).toBe(0);
        expect(s.beforeRender.length).toBe(0);
        // Idempotent.
        w.dispose();
        expect(c.count()).toBe(0);
        expect(s.beforeRender.length).toBe(0);
    });

    it("jumpTo after dispose moves the camera but does not re-enable controls", () => {
        const c = makeCanvas();
        const s = makeScene();
        const w = createWalkthrough(c.canvas, s.scene, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
        w.dispose();
        w.jumpTo({ x: 3, y: 0, z: 0 }, { x: 3, y: 0, z: 5 });
        expect(w.camera.position.x).toBe(3);
        expect(c.count()).toBe(0);
        expect(s.beforeRender.length).toBe(0);
    });

    it("leaves the canvas tabindex alone if the app had set one", () => {
        const c = makeCanvas();
        c.attrs.set("tabindex", "-1");
        const s = makeScene();
        const w = createWalkthrough(c.canvas, s.scene, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
        w.dispose();
        expect(c.attrs.get("tabindex")).toBe("-1");
    });

    it("removes the tabindex it added", () => {
        const c = makeCanvas();
        const s = makeScene();
        const w = createWalkthrough(c.canvas, s.scene, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
        expect(c.attrs.has("tabindex")).toBe(true);
        w.dispose();
        expect(c.attrs.has("tabindex")).toBe(false);
    });
});
