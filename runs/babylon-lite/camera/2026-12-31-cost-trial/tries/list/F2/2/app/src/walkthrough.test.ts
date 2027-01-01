import { describe, expect, it } from "vitest";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";
import { createWalkthrough } from "./walkthrough.ts";

type Listener = (e: unknown) => void;

class FakeCanvas {
    private attrs = new Map<string, string>();
    private listeners = new Map<string, Set<Listener>>();

    get tabIndex(): number {
        return Number(this.attrs.get("tabindex") ?? -1);
    }
    set tabIndex(v: number) {
        this.attrs.set("tabindex", String(v));
    }
    hasAttribute(name: string): boolean {
        return this.attrs.has(name);
    }
    removeAttribute(name: string): void {
        this.attrs.delete(name);
    }
    addEventListener(type: string, fn: Listener): void {
        if (!this.listeners.has(type)) this.listeners.set(type, new Set());
        this.listeners.get(type)!.add(fn);
    }
    removeEventListener(type: string, fn: Listener): void {
        this.listeners.get(type)?.delete(fn);
    }
    setPointerCapture(): void {}
    releasePointerCapture(): void {}
    dispatch(type: string, e: object): void {
        for (const fn of [...(this.listeners.get(type) ?? [])]) fn(e);
    }
    listenerCount(): number {
        let n = 0;
        for (const s of this.listeners.values()) n += s.size;
        return n;
    }
}

function makeScene() {
    return { _beforeRender: [] as Array<(ms: number) => void>, camera: null } as unknown as SceneContext & {
        _beforeRender: Array<(ms: number) => void>;
    };
}

function frames(scene: { _beforeRender: Array<(ms: number) => void> }, n: number): void {
    for (let i = 0; i < n; i++) for (const f of [...scene._beforeRender]) f(16);
}

function dir(from: { x: number; y: number; z: number }, to: { x: number; y: number; z: number }) {
    const d = { x: to.x - from.x, y: to.y - from.y, z: to.z - from.z };
    const len = Math.hypot(d.x, d.y, d.z);
    return { x: d.x / len, y: d.y / len, z: d.z / len };
}

function dot(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): number {
    return a.x * b.x + a.y * b.y + a.z * b.z;
}

const eye = { x: 0, y: 2, z: 0 };
const target = { x: 0, y: 2, z: 10 };

describe("createWalkthrough", () => {
    it("starts at eye looking at target and is scene.camera", () => {
        const canvas = new FakeCanvas() as unknown as HTMLCanvasElement;
        const scene = makeScene();
        const w = createWalkthrough(canvas, scene, eye, target);
        expect(scene.camera).toBe(w.camera);
        expect(w.camera.position).toMatchObject(eye);
        expect(w.camera.target).toMatchObject(target);
    });

    it("W flies toward the target", () => {
        const c = new FakeCanvas();
        const scene = makeScene();
        const w = createWalkthrough(c as unknown as HTMLCanvasElement, scene, eye, target);
        c.dispatch("keydown", { code: "KeyW" });
        frames(scene, 10);
        c.dispatch("keyup", { code: "KeyW" });
        frames(scene, 120); // let the momentum decay
        const moved = { x: w.camera.position.x - eye.x, y: w.camera.position.y - eye.y, z: w.camera.position.z - eye.z };
        expect(Math.hypot(moved.x, moved.y, moved.z)).toBeGreaterThan(0.5);
        expect(dot(dir(eye, target), dir({ x: 0, y: 0, z: 0 }, moved))).toBeGreaterThan(0.9999);
    });

    it("jumpTo sets the pose, and W then flies toward the new target", () => {
        const c = new FakeCanvas();
        const scene = makeScene();
        const w = createWalkthrough(c as unknown as HTMLCanvasElement, scene, eye, target);
        const eye2 = { x: 5, y: 1, z: -4 };
        const target2 = { x: -3, y: 4, z: 6 };
        w.jumpTo(eye2, target2);
        expect(w.camera.position).toMatchObject(eye2);
        expect(w.camera.target).toMatchObject(target2);

        c.dispatch("keydown", { code: "KeyW" });
        frames(scene, 10);
        c.dispatch("keyup", { code: "KeyW" });
        frames(scene, 120);
        const moved = dir(eye2, w.camera.position);
        expect(dot(dir(eye2, target2), moved)).toBeGreaterThan(0.9999);
        expect(dot(dir(eye, target), moved)).toBeLessThan(0.99);
    });

    it("jumpTo drops the motion from before the jump", () => {
        const c = new FakeCanvas();
        const scene = makeScene();
        const w = createWalkthrough(c as unknown as HTMLCanvasElement, scene, eye, target);
        c.dispatch("keydown", { code: "KeyW" });
        frames(scene, 30);
        c.dispatch("keyup", { code: "KeyW" });
        const eye2 = { x: 1, y: 1, z: 1 };
        w.jumpTo(eye2, { x: 1, y: 1, z: 9 });
        frames(scene, 300);
        expect(w.camera.position.x).toBeCloseTo(eye2.x, 9);
        expect(w.camera.position.y).toBeCloseTo(eye2.y, 9);
        expect(w.camera.position.z).toBeCloseTo(eye2.z, 9);
    });

    it("a small drag turns the view a little from the jumped-to view", () => {
        const c = new FakeCanvas();
        const scene = makeScene();
        const w = createWalkthrough(c as unknown as HTMLCanvasElement, scene, eye, target);
        const eye2 = { x: 5, y: 1, z: -4 };
        const target2 = { x: -3, y: 1, z: 6 };
        w.jumpTo(eye2, target2);
        const before = dir(eye2, target2);
        c.dispatch("pointerdown", { button: 0, pointerId: 1, clientX: 0, clientY: 0 });
        c.dispatch("pointermove", { pointerId: 1, clientX: 20, clientY: 0 });
        c.dispatch("pointerup", { pointerId: 1 });
        frames(scene, 300);
        const after = dir(w.camera.position, w.camera.target);
        expect(w.camera.position).toMatchObject(eye2);
        const turn = Math.acos(Math.min(1, dot(before, after)));
        expect(turn).toBeGreaterThan(0.01);
        expect(turn).toBeLessThan(0.3);
    });

    it("dispose removes canvas listeners and the frame hook, and undoes the tabindex", () => {
        const c = new FakeCanvas();
        const scene = makeScene();
        const w = createWalkthrough(c as unknown as HTMLCanvasElement, scene, eye, target);
        expect(c.hasAttribute("tabindex")).toBe(true);
        expect(c.listenerCount()).toBeGreaterThan(0);
        w.dispose();
        expect(c.listenerCount()).toBe(0);
        expect(scene._beforeRender.length).toBe(0);
        expect(c.hasAttribute("tabindex")).toBe(false);

        c.dispatch("keydown", { code: "KeyW" });
        frames(scene, 20);
        expect(w.camera.position).toMatchObject(eye);
    });

    it("jumpTo after dispose moves the camera but attaches nothing", () => {
        const c = new FakeCanvas();
        const scene = makeScene();
        const w = createWalkthrough(c as unknown as HTMLCanvasElement, scene, eye, target);
        w.dispose();
        w.jumpTo({ x: 2, y: 2, z: 2 }, { x: 2, y: 2, z: 3 });
        expect(w.camera.position).toMatchObject({ x: 2, y: 2, z: 2 });
        expect(c.listenerCount()).toBe(0);
        expect(scene._beforeRender.length).toBe(0);
    });

    it("keeps a tabindex the canvas already had", () => {
        const c = new FakeCanvas();
        c.tabIndex = 3;
        const scene = makeScene();
        const w = createWalkthrough(c as unknown as HTMLCanvasElement, scene, eye, target);
        w.dispose();
        expect(c.tabIndex).toBe(3);
    });
});
