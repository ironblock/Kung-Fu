import { describe, expect, it } from "vitest";
import type { SceneContext } from "@babylonjs/lite";
import { createWalkthrough } from "./walkthrough";

type Vec = { x: number; y: number; z: number };

/** Minimal canvas: a real EventTarget that counts live listeners. */
function fakeCanvas() {
    const target = new EventTarget();
    const live = new Map<string, Set<unknown>>();
    const attrs = new Map<string, string>();
    const canvas = {
        tabIndex: -1,
        addEventListener(type: string, fn: EventListener) {
            if (!live.has(type)) live.set(type, new Set());
            live.get(type)!.add(fn);
            target.addEventListener(type, fn);
        },
        removeEventListener(type: string, fn: EventListener) {
            live.get(type)?.delete(fn);
            target.removeEventListener(type, fn);
        },
        dispatchEvent: (e: Event) => target.dispatchEvent(e),
        hasAttribute: (n: string) => attrs.has(n),
        setAttribute: (n: string, v: string) => attrs.set(n, v),
        setPointerCapture() {},
        releasePointerCapture() {},
        listenerCount: () => [...live.values()].reduce((n, s) => n + s.size, 0),
    };
    return canvas;
}

function fakeScene() {
    return { camera: null, _beforeRender: [] as ((d: number) => void)[] };
}

function frames(scene: ReturnType<typeof fakeScene>, n: number) {
    for (let i = 0; i < n; i++) for (const cb of [...scene._beforeRender]) cb(16);
}

function ev(type: string, props: Record<string, unknown>) {
    return Object.assign(new Event(type), props);
}

function dir(from: Vec, to: Vec) {
    const x = to.x - from.x, y = to.y - from.y, z = to.z - from.z;
    const l = Math.hypot(x, y, z);
    return { x: x / l, y: y / l, z: z / l };
}

function setup(eye: Vec, target: Vec) {
    const canvas = fakeCanvas();
    const scene = fakeScene();
    const w = createWalkthrough(canvas as unknown as HTMLCanvasElement, scene as unknown as SceneContext, eye, target);
    return { canvas, scene, w };
}

const pos = (w: { camera: { position: Vec } }) => ({ x: w.camera.position.x, y: w.camera.position.y, z: w.camera.position.z });
const tgt = (w: { camera: { target: Vec } }) => ({ x: w.camera.target.x, y: w.camera.target.y, z: w.camera.target.z });

describe("createWalkthrough", () => {
    it("shows the camera at eye looking at target, as scene.camera", () => {
        const { scene, w } = setup({ x: 0, y: 2, z: -10 }, { x: 0, y: 0, z: 0 });
        expect(scene.camera).toBe(w.camera);
        expect(pos(w)).toEqual({ x: 0, y: 2, z: -10 });
        expect(tgt(w)).toEqual({ x: 0, y: 0, z: 0 });
    });

    it("after jumpTo, W flies toward the new target", () => {
        const { canvas, scene, w } = setup({ x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 });
        const eye = { x: 5, y: 3, z: 5 };
        const target = { x: -1, y: 1, z: 2 };
        w.jumpTo(eye, target);
        expect(pos(w)).toEqual(eye);
        expect(tgt(w)).toEqual(target);

        canvas.dispatchEvent(ev("keydown", { code: "KeyW" }));
        frames(scene, 5);
        canvas.dispatchEvent(ev("keyup", { code: "KeyW" }));

        const want = dir(eye, target);
        const moved = dir(eye, pos(w));
        expect(moved.x).toBeCloseTo(want.x, 6);
        expect(moved.y).toBeCloseTo(want.y, 6);
        expect(moved.z).toBeCloseTo(want.z, 6);
        const look = dir(pos(w), tgt(w));
        expect(look.x).toBeCloseTo(want.x, 6);
        expect(look.y).toBeCloseTo(want.y, 6);
        expect(look.z).toBeCloseTo(want.z, 6);
    });

    it("after jumpTo, a small drag turns the view only a little from the new view", () => {
        const { canvas, scene, w } = setup({ x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 });
        const eye = { x: 5, y: 3, z: 5 };
        const target = { x: -1, y: 1, z: 2 };
        w.jumpTo(eye, target);

        canvas.dispatchEvent(ev("pointerdown", { button: 0, pointerId: 1, clientX: 100, clientY: 100 }));
        canvas.dispatchEvent(ev("pointermove", { pointerId: 1, clientX: 103, clientY: 101 }));
        canvas.dispatchEvent(ev("pointerup", { pointerId: 1 }));
        frames(scene, 60);

        expect(pos(w)).toEqual(eye);
        const want = dir(eye, target);
        const look = dir(pos(w), tgt(w));
        const dot = look.x * want.x + look.y * want.y + look.z * want.z;
        expect(dot).toBeGreaterThan(Math.cos(0.05)); // turned < ~3 degrees
        expect(dot).toBeLessThan(1 - 1e-9); // but it did turn
    });

    it("momentum from before the jump does not carry the viewer off the new viewpoint", () => {
        const { canvas, scene, w } = setup({ x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 });
        canvas.dispatchEvent(ev("keydown", { code: "KeyW" }));
        frames(scene, 5);
        canvas.dispatchEvent(ev("keyup", { code: "KeyW" }));
        canvas.dispatchEvent(ev("pointerdown", { button: 0, pointerId: 1, clientX: 0, clientY: 0 }));
        canvas.dispatchEvent(ev("pointermove", { pointerId: 1, clientX: 200, clientY: 50 }));
        canvas.dispatchEvent(ev("pointerup", { pointerId: 1 }));

        const eye = { x: 5, y: 3, z: 5 };
        const target = { x: -1, y: 1, z: 2 };
        w.jumpTo(eye, target);
        frames(scene, 60);
        expect(pos(w)).toEqual(eye);
        expect(tgt(w)).toEqual(target);
    });

    it("dispose removes every canvas listener and the per-frame hook", () => {
        const { canvas, scene, w } = setup({ x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 });
        w.jumpTo({ x: 1, y: 1, z: 1 }, { x: 0, y: 0, z: 0 });
        w.jumpTo({ x: 2, y: 1, z: 1 }, { x: 0, y: 0, z: 0 });
        expect(scene._beforeRender.length).toBe(1);
        w.dispose();
        expect(canvas.listenerCount()).toBe(0);
        expect(scene._beforeRender.length).toBe(0);
        w.jumpTo({ x: 3, y: 1, z: 1 }, { x: 0, y: 0, z: 0 });
        w.dispose();
        expect(canvas.listenerCount()).toBe(0);
        expect(scene._beforeRender.length).toBe(0);
    });
});
