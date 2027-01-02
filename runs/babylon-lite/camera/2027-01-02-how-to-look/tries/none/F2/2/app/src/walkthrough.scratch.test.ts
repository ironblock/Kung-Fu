import { describe, it, expect } from "vitest";
import { createWalkthrough } from "./walkthrough.ts";

function makeCanvas() {
    const target = new EventTarget();
    const counts = { add: 0, remove: 0 };
    const canvas: any = {
        tabIndex: -1,
        hasAttribute: () => false,
        setPointerCapture() {},
        releasePointerCapture() {},
        addEventListener(type: string, fn: any) {
            counts.add++;
            target.addEventListener(type, fn);
        },
        removeEventListener(type: string, fn: any) {
            counts.remove++;
            target.removeEventListener(type, fn);
        },
        dispatch(type: string, props: Record<string, unknown> = {}) {
            target.dispatchEvent(Object.assign(new Event(type), props));
        },
        live() {
            return counts.add - counts.remove;
        },
    };
    return canvas;
}

function makeScene() {
    return { _beforeRender: [] as Array<(ms: number) => void>, camera: null as any };
}

const frame = (scene: any, n = 1) => {
    for (let i = 0; i < n; i++) for (const f of [...scene._beforeRender]) f(16.7);
};

describe("createWalkthrough", () => {
    it("starts at eye looking at target and is scene.camera", () => {
        const canvas = makeCanvas();
        const scene = makeScene();
        const w = createWalkthrough(canvas, scene as any, { x: 0, y: 1, z: -5 }, { x: 0, y: 1, z: 0 });
        expect(scene.camera).toBe(w.camera);
        expect(w.camera.position.x).toBe(0);
        expect(w.camera.position.y).toBe(1);
        expect(w.camera.position.z).toBe(-5);
        expect(w.camera.target.z).toBe(0);
        expect(scene._beforeRender.length).toBe(1);
    });

    it("W moves toward the target; jumpTo re-aims W and drags from the new view", () => {
        const canvas = makeCanvas();
        const scene = makeScene();
        const w = createWalkthrough(canvas, scene as any, { x: 0, y: 1, z: -5 }, { x: 0, y: 1, z: 0 });

        canvas.dispatch("keydown", { code: "KeyW" });
        frame(scene, 10);
        canvas.dispatch("keyup", { code: "KeyW" });
        frame(scene, 200); // let inertia die out
        expect(w.camera.position.z).toBeGreaterThan(-5);
        expect(Math.abs(w.camera.position.x)).toBeLessThan(1e-9);

        // Jump to a new spot looking along +X, with a diagonal pitch.
        w.jumpTo({ x: 10, y: 2, z: 3 }, { x: 14, y: 3, z: 3 });
        expect(w.camera.position.x).toBe(10);
        expect(w.camera.target.x).toBe(14);
        frame(scene, 5); // no input: must not drift
        expect(w.camera.position.x).toBe(10);
        expect(w.camera.position.y).toBe(2);
        expect(w.camera.position.z).toBe(3);

        // W now flies toward the new target.
        const p0 = { x: w.camera.position.x, y: w.camera.position.y, z: w.camera.position.z };
        canvas.dispatch("keydown", { code: "KeyW" });
        frame(scene, 10);
        canvas.dispatch("keyup", { code: "KeyW" });
        frame(scene, 200);
        const dx = w.camera.position.x - p0.x;
        const dy = w.camera.position.y - p0.y;
        const dz = w.camera.position.z - p0.z;
        const len = Math.hypot(dx, dy, dz);
        const tx = 4, ty = 1, tz = 0;
        const tl = Math.hypot(tx, ty, tz);
        const dot = (dx * tx + dy * ty + dz * tz) / (len * tl);
        expect(len).toBeGreaterThan(0.5);
        expect(dot).toBeGreaterThan(0.999);

        // A small drag turns the view a little, from the new view.
        const before = { x: w.camera.target.x, y: w.camera.target.y, z: w.camera.target.z };
        canvas.dispatch("pointerdown", { button: 0, clientX: 100, clientY: 100, pointerId: 1 });
        canvas.dispatch("pointermove", { clientX: 110, clientY: 100, pointerId: 1 });
        canvas.dispatch("pointerup", { pointerId: 1 });
        frame(scene, 1);
        const moved = Math.hypot(
            w.camera.target.x - before.x,
            w.camera.target.y - before.y,
            w.camera.target.z - before.z,
        );
        expect(moved).toBeGreaterThan(0);
        expect(moved).toBeLessThan(1);
        expect(w.camera.target.x).toBeGreaterThan(before.x - 1); // still looking roughly forward
    });

    it("jump straight up or down does not produce NaN", () => {
        const canvas = makeCanvas();
        const scene = makeScene();
        const w = createWalkthrough(canvas, scene as any, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
        w.jumpTo({ x: 0, y: 0, z: 0 }, { x: 0, y: 10, z: 0 });
        canvas.dispatch("keydown", { code: "KeyW" });
        frame(scene, 5);
        for (const v of [w.camera.target.x, w.camera.target.y, w.camera.target.z]) expect(Number.isFinite(v)).toBe(true);
    });

    it("dispose removes listeners and the per-frame hook; jumpTo afterwards does not re-attach", () => {
        const canvas = makeCanvas();
        const scene = makeScene();
        const w = createWalkthrough(canvas, scene as any, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
        expect(canvas.live()).toBe(6);
        w.jumpTo({ x: 1, y: 0, z: 0 }, { x: 1, y: 0, z: 1 });
        expect(canvas.live()).toBe(6);
        expect(scene._beforeRender.length).toBe(1);
        w.dispose();
        expect(canvas.live()).toBe(0);
        expect(scene._beforeRender.length).toBe(0);
        w.jumpTo({ x: 5, y: 0, z: 0 }, { x: 5, y: 0, z: 1 });
        expect(canvas.live()).toBe(0);
        expect(scene._beforeRender.length).toBe(0);
        expect(w.camera.position.x).toBe(5);
        w.dispose(); // idempotent
        expect(canvas.live()).toBe(0);
    });
});
