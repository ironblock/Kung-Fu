import { describe, expect, it, vi } from "vitest";
import type { SceneContext } from "@babylonjs/lite";
import { createWalkthrough } from "./walkthrough";

class FakeCanvas extends EventTarget {
    tabIndex = -1;
    focused = 0;
    hasAttribute(name: string) {
        return name === "tabindex" && this.tabIndex >= 0;
    }
    setPointerCapture(_id: number) {}
    releasePointerCapture(_id: number) {}
    focus() {
        this.focused++;
    }
    key(type: "keydown" | "keyup", code: string) {
        this.dispatchEvent(Object.assign(new Event(type), { code }));
    }
    pointer(type: "pointerdown" | "pointermove" | "pointerup", x: number, y: number) {
        this.dispatchEvent(Object.assign(new Event(type), { button: 0, pointerId: 1, clientX: x, clientY: y }));
    }
}

function makeScene() {
    const scene = { _beforeRender: [] as Array<(ms: number) => void>, camera: null };
    return {
        scene: scene as unknown as SceneContext,
        frame(ms = 16) {
            for (const cb of [...scene._beforeRender]) cb(ms);
        },
        hooks: () => scene._beforeRender.length,
    };
}

const V = (x: number, y: number, z: number) => ({ x, y, z });

// Copy x/y/z through the getters; spreading an ObservableVec3 copies only its private fields.
const snap = (v: { x: number; y: number; z: number }) => ({ x: v.x, y: v.y, z: v.z });

function unit(a: { x: number; y: number; z: number }) {
    const l = Math.hypot(a.x, a.y, a.z);
    return { x: a.x / l, y: a.y / l, z: a.z / l };
}

describe("createWalkthrough", () => {
    it("starts at eye looking at target and is the scene camera", () => {
        const canvas = new FakeCanvas();
        const { scene } = makeScene();
        const wt = createWalkthrough(canvas as unknown as HTMLCanvasElement, scene, V(1, 2, 3), V(1, 2, 13));
        expect(scene.camera).toBe(wt.camera);
        expect(snap(wt.camera.position)).toEqual({ x: 1, y: 2, z: 3 });
        expect(snap(wt.camera.target)).toEqual({ x: 1, y: 2, z: 13 });
        wt.dispose();
    });

    it("W flies toward the starting target", () => {
        const canvas = new FakeCanvas();
        const fake = makeScene();
        const wt = createWalkthrough(canvas as unknown as HTMLCanvasElement, fake.scene, V(0, 0, 0), V(0, 0, 10));
        canvas.key("keydown", "KeyW");
        fake.frame();
        canvas.key("keyup", "KeyW");
        const p = wt.camera.position;
        expect(p.x).toBeCloseTo(0, 6);
        expect(p.y).toBeCloseTo(0, 6);
        expect(p.z).toBeGreaterThan(0);
        wt.dispose();
    });

    it("jumpTo moves the eye and target, and W then flies toward the new target", () => {
        const canvas = new FakeCanvas();
        const fake = makeScene();
        const wt = createWalkthrough(canvas as unknown as HTMLCanvasElement, fake.scene, V(0, 0, 0), V(0, 0, 10));

        // Jump somewhere with a sideways and upward component.
        wt.jumpTo(V(5, 2, -3), V(9, 6, 1));
        expect(snap(wt.camera.position)).toEqual({ x: 5, y: 2, z: -3 });
        expect(snap(wt.camera.target)).toEqual({ x: 9, y: 6, z: 1 });

        const before = snap(wt.camera.position);
        canvas.key("keydown", "KeyW");
        for (let i = 0; i < 5; i++) fake.frame();
        canvas.key("keyup", "KeyW");

        const moved = unit({
            x: wt.camera.position.x - before.x,
            y: wt.camera.position.y - before.y,
            z: wt.camera.position.z - before.z,
        });
        const expected = unit({ x: 4, y: 4, z: 4 });
        expect(moved.x).toBeCloseTo(expected.x, 5);
        expect(moved.y).toBeCloseTo(expected.y, 5);
        expect(moved.z).toBeCloseTo(expected.z, 5);
        wt.dispose();
    });

    it("jumpTo clears leftover inertia from the previous view", () => {
        const canvas = new FakeCanvas();
        const fake = makeScene();
        const wt = createWalkthrough(canvas as unknown as HTMLCanvasElement, fake.scene, V(0, 0, 0), V(0, 0, 10));
        canvas.key("keydown", "KeyW");
        for (let i = 0; i < 10; i++) fake.frame();
        canvas.key("keyup", "KeyW");

        wt.jumpTo(V(100, 0, 100), V(100, 0, 110));
        for (let i = 0; i < 30; i++) fake.frame();
        expect(snap(wt.camera.position)).toEqual({ x: 100, y: 0, z: 100 });
        wt.dispose();
    });

    it("a small drag turns the view a little from the jumped-to view", () => {
        const canvas = new FakeCanvas();
        const fake = makeScene();
        const wt = createWalkthrough(canvas as unknown as HTMLCanvasElement, fake.scene, V(0, 0, 0), V(0, 0, 10));
        wt.jumpTo(V(0, 0, 0), V(0, 0, 10));

        const t0 = snap(wt.camera.target);
        canvas.pointer("pointerdown", 100, 100);
        canvas.pointer("pointermove", 120, 100);
        canvas.pointer("pointerup", 120, 100);
        for (let i = 0; i < 60; i++) fake.frame();

        // Angle between the view direction before and after the drag.
        const a = unit({ x: t0.x, y: t0.y, z: t0.z });
        const b = unit({ x: wt.camera.target.x, y: wt.camera.target.y, z: wt.camera.target.z });
        const dot = Math.min(1, Math.max(-1, a.x * b.x + a.y * b.y + a.z * b.z));
        const angle = Math.acos(dot);
        // Turned a little, not flipped or wildly swung.
        expect(angle).toBeGreaterThan(1e-3);
        expect(angle).toBeLessThan(Math.PI / 4);
        wt.dispose();
    });

    it("jumpTo focuses the canvas so keys keep working after a button click", () => {
        const canvas = new FakeCanvas();
        const fake = makeScene();
        const wt = createWalkthrough(canvas as unknown as HTMLCanvasElement, fake.scene, V(0, 0, 0), V(0, 0, 10));
        const focusBefore = canvas.focused;
        wt.jumpTo(V(0, 0, 0), V(0, 0, 10));
        expect(canvas.focused).toBe(focusBefore + 1);
        wt.dispose();
    });

    it("dispose removes canvas listeners and the per-frame hook", () => {
        const canvas = new FakeCanvas();
        const fake = makeScene();
        const addSpy = vi.spyOn(canvas, "addEventListener");
        const removeSpy = vi.spyOn(canvas, "removeEventListener");
        const wt = createWalkthrough(canvas as unknown as HTMLCanvasElement, fake.scene, V(0, 0, 0), V(0, 0, 10));
        wt.jumpTo(V(0, 0, 0), V(0, 0, 10));
        wt.dispose();

        expect(removeSpy.mock.calls.length).toBe(addSpy.mock.calls.length);
        for (const [type, fn] of addSpy.mock.calls) {
            expect(removeSpy).toHaveBeenCalledWith(type, fn);
        }
        expect(fake.hooks()).toBe(0);

        const before = snap(wt.camera.position);
        canvas.key("keydown", "KeyW");
        fake.frame();
        expect(snap(wt.camera.position)).toEqual(before);
    });

    it("dispose is idempotent and jumpTo after dispose throws", () => {
        const canvas = new FakeCanvas();
        const fake = makeScene();
        const wt = createWalkthrough(canvas as unknown as HTMLCanvasElement, fake.scene, V(0, 0, 0), V(0, 0, 10));
        wt.dispose();
        expect(() => wt.dispose()).not.toThrow();
        expect(() => wt.jumpTo(V(0, 0, 0), V(0, 0, 1))).toThrow();
        expect(fake.hooks()).toBe(0);
    });
});
