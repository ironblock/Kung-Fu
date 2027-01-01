import { describe, expect, it } from "vitest";
import type { SceneContext } from "@babylonjs/lite";
import { createWalkthrough } from "./walkthrough.ts";

/** Minimal canvas stand-in: real event dispatch, plus the pointer/focus members the controls use. */
class FakeCanvas extends EventTarget {
    tabIndex = -1;
    attrs = new Set<string>();
    captured: number[] = [];
    hasAttribute(name: string): boolean {
        return this.attrs.has(name);
    }
    setPointerCapture(id: number): void {
        this.captured.push(id);
    }
    releasePointerCapture(id: number): void {
        this.captured = this.captured.filter((x) => x !== id);
    }
}

function fire(target: EventTarget, type: string, props: Record<string, unknown>): void {
    target.dispatchEvent(Object.assign(new Event(type), props));
}

function frame(scene: { _beforeRender: Array<(ms: number) => void> }, ms = 16): void {
    for (const cb of [...scene._beforeRender]) cb(ms);
}

function makeScene(): { _beforeRender: Array<(ms: number) => void>; camera: unknown } {
    return { _beforeRender: [], camera: null };
}

const eye = { x: 0, y: 2, z: -10 };
const target = { x: 0, y: 2, z: 0 };

describe("createWalkthrough", () => {
    it("places the camera at eye looking at target and makes it the scene camera", () => {
        const canvas = new FakeCanvas();
        const scene = makeScene();
        const wt = createWalkthrough(canvas as unknown as HTMLCanvasElement, scene as unknown as SceneContext, eye, target);
        expect(wt.camera.position.x).toBe(0);
        expect(wt.camera.position.y).toBe(2);
        expect(wt.camera.position.z).toBe(-10);
        expect(wt.camera.target.z).toBe(0);
        expect(scene.camera).toBe(wt.camera);
        expect(canvas.tabIndex).toBe(0);
    });

    it("W flies toward the camera's target", () => {
        const canvas = new FakeCanvas();
        const scene = makeScene();
        const wt = createWalkthrough(canvas as unknown as HTMLCanvasElement, scene as unknown as SceneContext, eye, target);
        fire(canvas, "keydown", { code: "KeyW" });
        frame(scene);
        expect(wt.camera.position.z).toBeGreaterThan(-10);
        expect(Math.abs(wt.camera.position.x)).toBeLessThan(1e-9);
        expect(wt.camera.position.y).toBeCloseTo(2, 9);
    });

    it("jumpTo moves to the new eye and looking at the new target", () => {
        const canvas = new FakeCanvas();
        const scene = makeScene();
        const wt = createWalkthrough(canvas as unknown as HTMLCanvasElement, scene as unknown as SceneContext, eye, target);
        wt.jumpTo({ x: 5, y: 1, z: 3 }, { x: 5, y: 1, z: 13 });
        expect(wt.camera.position.x).toBe(5);
        expect(wt.camera.position.y).toBe(1);
        expect(wt.camera.position.z).toBe(3);
        expect(wt.camera.target.x).toBe(5);
        expect(wt.camera.target.z).toBe(13);
        expect(scene.camera).toBe(wt.camera);
    });

    it("after jumpTo, W flies toward the new target (direction is not the old one)", () => {
        const canvas = new FakeCanvas();
        const scene = makeScene();
        const wt = createWalkthrough(canvas as unknown as HTMLCanvasElement, scene as unknown as SceneContext, eye, target);
        // New view looks along +X.
        wt.jumpTo({ x: 0, y: 0, z: 0 }, { x: 10, y: 0, z: 0 });
        fire(canvas, "keydown", { code: "KeyW" });
        frame(scene);
        expect(wt.camera.position.x).toBeGreaterThan(0);
        expect(Math.abs(wt.camera.position.z)).toBeLessThan(1e-9);
        expect(Math.abs(wt.camera.position.y)).toBeLessThan(1e-9);
    });

    it("after jumpTo, W works for a view that looks up and to the side", () => {
        const canvas = new FakeCanvas();
        const scene = makeScene();
        const wt = createWalkthrough(canvas as unknown as HTMLCanvasElement, scene as unknown as SceneContext, eye, target);
        const e = { x: 1, y: 0, z: 1 };
        const t = { x: 4, y: 4, z: 5 }; // direction (3,4,4)
        wt.jumpTo(e, t);
        fire(canvas, "keydown", { code: "KeyW" });
        frame(scene);
        const moved = { x: wt.camera.position.x - e.x, y: wt.camera.position.y - e.y, z: wt.camera.position.z - e.z };
        const len = Math.hypot(moved.x, moved.y, moved.z);
        const want = { x: 3 / Math.hypot(3, 4, 4), y: 4 / Math.hypot(3, 4, 4), z: 4 / Math.hypot(3, 4, 4) };
        expect(len).toBeGreaterThan(0);
        expect(moved.x / len).toBeCloseTo(want.x, 6);
        expect(moved.y / len).toBeCloseTo(want.y, 6);
        expect(moved.z / len).toBeCloseTo(want.z, 6);
    });

    it("a small drag turns the view from the new pose", () => {
        const canvas = new FakeCanvas();
        const scene = makeScene();
        const wt = createWalkthrough(canvas as unknown as HTMLCanvasElement, scene as unknown as SceneContext, eye, target);
        wt.jumpTo({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 });
        const dirOf = (): { x: number; y: number; z: number } => {
            const c = wt.camera;
            const d = { x: c.target.x - c.position.x, y: c.target.y - c.position.y, z: c.target.z - c.position.z };
            const n = Math.hypot(d.x, d.y, d.z);
            return { x: d.x / n, y: d.y / n, z: d.z / n };
        };
        const a = dirOf();
        fire(canvas, "pointerdown", { button: 0, pointerId: 1, clientX: 100, clientY: 100 });
        fire(canvas, "pointermove", { pointerId: 1, clientX: 110, clientY: 100 });
        fire(canvas, "pointerup", { pointerId: 1, clientX: 110, clientY: 100 });
        frame(scene);
        const b = dirOf();
        const angle = Math.acos(Math.min(1, a.x * b.x + a.y * b.y + a.z * b.z));
        expect(angle).toBeGreaterThan(0);
        expect(angle).toBeLessThan(0.05); // ~10px at the default sensitivity is ~0.005 rad
        expect(wt.camera.position.x).toBe(0);
        expect(wt.camera.position.z).toBe(0);
    });

    it("jumpTo does not carry over motion from the previous view", () => {
        const canvas = new FakeCanvas();
        const scene = makeScene();
        const wt = createWalkthrough(canvas as unknown as HTMLCanvasElement, scene as unknown as SceneContext, eye, target);
        fire(canvas, "keydown", { code: "KeyW" });
        frame(scene);
        frame(scene);
        fire(canvas, "keyup", { code: "KeyW" });
        wt.jumpTo({ x: 7, y: 3, z: 7 }, { x: 7, y: 3, z: 17 });
        for (let i = 0; i < 30; i++) frame(scene);
        expect(wt.camera.position.x).toBe(7);
        expect(wt.camera.position.y).toBe(3);
        expect(wt.camera.position.z).toBe(7);
    });

    it("jumpTo keeps a single set of controls (no duplicate listeners or per-frame hooks)", () => {
        const canvas = new FakeCanvas();
        const scene = makeScene();
        const wt = createWalkthrough(canvas as unknown as HTMLCanvasElement, scene as unknown as SceneContext, eye, target);
        wt.jumpTo(eye, target);
        wt.jumpTo(eye, target);
        wt.jumpTo(eye, target);
        expect(scene._beforeRender.length).toBe(1);
    });

    it("dispose removes the per-frame hook and canvas listeners", () => {
        const canvas = new FakeCanvas();
        const scene = makeScene();
        const wt = createWalkthrough(canvas as unknown as HTMLCanvasElement, scene as unknown as SceneContext, eye, target);
        wt.jumpTo({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 });
        wt.dispose();
        expect(scene._beforeRender.length).toBe(0);
        const x = wt.camera.position.x;
        const z = wt.camera.position.z;
        fire(canvas, "keydown", { code: "KeyW" });
        frame(scene);
        fire(canvas, "pointerdown", { button: 0, pointerId: 2, clientX: 0, clientY: 0 });
        fire(canvas, "pointermove", { pointerId: 2, clientX: 50, clientY: 0 });
        frame(scene);
        expect(wt.camera.position.x).toBe(x);
        expect(wt.camera.position.z).toBe(z);
        expect(canvas.captured).toEqual([]); // pointerdown after dispose must not be handled
    });

    it("dispose is idempotent and jumpTo after dispose does not reattach controls", () => {
        const canvas = new FakeCanvas();
        const scene = makeScene();
        const wt = createWalkthrough(canvas as unknown as HTMLCanvasElement, scene as unknown as SceneContext, eye, target);
        wt.dispose();
        wt.dispose();
        wt.jumpTo({ x: 1, y: 1, z: 1 }, { x: 1, y: 1, z: 2 });
        expect(scene._beforeRender.length).toBe(0);
        expect(wt.camera.position.x).toBe(1);
        fire(canvas, "keydown", { code: "KeyW" });
        frame(scene);
        expect(wt.camera.position.z).toBe(1);
    });
});
