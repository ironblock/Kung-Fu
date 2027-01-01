import { describe, expect, it } from "vitest";
import type { SceneContext } from "@babylonjs/lite";
import { createWalkthrough } from "./walkthrough";

type Vec = { x: number; y: number; z: number };

function fakeCanvas() {
    const target = new EventTarget();
    const listeners = new Map<string, Set<unknown>>();
    const canvas = {
        tabIndex: -1,
        hasAttribute: () => false,
        setPointerCapture() {},
        releasePointerCapture() {},
        addEventListener(t: string, l: EventListener) {
            if (!listeners.has(t)) listeners.set(t, new Set());
            listeners.get(t)!.add(l);
            target.addEventListener(t, l);
        },
        removeEventListener(t: string, l: EventListener) {
            listeners.get(t)?.delete(l);
            target.removeEventListener(t, l);
        },
        dispatchEvent: (e: Event) => target.dispatchEvent(e),
    };
    const count = () => [...listeners.values()].reduce((n, s) => n + s.size, 0);
    return { canvas: canvas as unknown as HTMLCanvasElement, count };
}

function ev(type: string, props: Record<string, unknown>): Event {
    const e = new Event(type);
    for (const [k, v] of Object.entries(props)) Object.defineProperty(e, k, { value: v });
    return e;
}

function fakeScene() {
    return { camera: null, _beforeRender: [] as ((dt: number) => void)[] } as unknown as SceneContext & {
        _beforeRender: ((dt: number) => void)[];
    };
}

const frames = (scene: ReturnType<typeof fakeScene>, n: number) => {
    for (let i = 0; i < n; i++) for (const f of [...scene._beforeRender]) f(16);
};

const sub = (a: Vec, b: Vec) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const norm = (v: Vec) => {
    const l = Math.hypot(v.x, v.y, v.z);
    return { x: v.x / l, y: v.y / l, z: v.z / l };
};
const dot = (a: Vec, b: Vec) => a.x * b.x + a.y * b.y + a.z * b.z;
const viewDir = (cam: { position: Vec; target: Vec }) => norm(sub(cam.target, cam.position));

describe("walkthrough", () => {
    it("creates the scene camera at eye looking at target", () => {
        const { canvas } = fakeCanvas();
        const scene = fakeScene();
        const w = createWalkthrough(canvas, scene, { x: 0, y: 1, z: -5 }, { x: 0, y: 1, z: 0 });
        expect(scene.camera).toBe(w.camera);
        expect([w.camera.position.x, w.camera.position.y, w.camera.position.z]).toEqual([0, 1, -5]);
        expect([w.camera.target.x, w.camera.target.y, w.camera.target.z]).toEqual([0, 1, 0]);
        w.dispose();
    });

    it("after jumpTo, W flies toward the new target", () => {
        const { canvas } = fakeCanvas();
        const scene = fakeScene();
        const w = createWalkthrough(canvas, scene, { x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 });
        const eye = { x: 3, y: 4, z: 5 };
        const tgt = { x: -7, y: 1, z: 20 };
        w.jumpTo(eye, tgt);
        expect([w.camera.position.x, w.camera.position.y, w.camera.position.z]).toEqual([3, 4, 5]);
        expect([w.camera.target.x, w.camera.target.y, w.camera.target.z]).toEqual([-7, 1, 20]);

        const want = norm(sub(tgt, eye));
        canvas.dispatchEvent(ev("keydown", { code: "KeyW" }));
        frames(scene, 10);
        canvas.dispatchEvent(ev("keyup", { code: "KeyW" }));
        const moved = sub(w.camera.position, eye);
        expect(Math.hypot(moved.x, moved.y, moved.z)).toBeGreaterThan(0);
        expect(dot(norm(moved), want)).toBeCloseTo(1, 6);
        expect(dot(viewDir(w.camera), want)).toBeCloseTo(1, 6);
        w.dispose();
    });

    it("after jumpTo, a small drag turns the view only a little", () => {
        const { canvas } = fakeCanvas();
        const scene = fakeScene();
        const w = createWalkthrough(canvas, scene, { x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 });
        const eye = { x: 0, y: 0, z: 0 };
        const tgt = { x: -10, y: -2, z: 1 };
        w.jumpTo(eye, tgt);
        canvas.dispatchEvent(ev("pointerdown", { button: 0, pointerId: 1, clientX: 100, clientY: 100 }));
        canvas.dispatchEvent(ev("pointermove", { button: 0, pointerId: 1, clientX: 104, clientY: 101 }));
        canvas.dispatchEvent(ev("pointerup", { button: 0, pointerId: 1, clientX: 104, clientY: 101 }));
        frames(scene, 60);
        const d = dot(viewDir(w.camera), norm(sub(tgt, eye)));
        expect(d).toBeLessThan(1 - 1e-9); // it did turn
        expect(d).toBeGreaterThan(Math.cos(0.1)); // by less than ~6 degrees
        w.dispose();
    });

    it("drops leftover motion from the previous view on jumpTo", () => {
        const { canvas } = fakeCanvas();
        const scene = fakeScene();
        const w = createWalkthrough(canvas, scene, { x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 });
        canvas.dispatchEvent(ev("keydown", { code: "KeyD" }));
        frames(scene, 5);
        // keyup never reaches the canvas (e.g. focus moved to a viewpoint button)
        w.jumpTo({ x: 1, y: 2, z: 3 }, { x: 1, y: 2, z: 10 });
        frames(scene, 30);
        expect([w.camera.position.x, w.camera.position.y, w.camera.position.z]).toEqual([1, 2, 3]);
        expect([w.camera.target.x, w.camera.target.y, w.camera.target.z]).toEqual([1, 2, 10]);
        w.dispose();
    });

    it("dispose removes all canvas listeners and per-frame hooks", () => {
        const { canvas, count } = fakeCanvas();
        const scene = fakeScene();
        const w = createWalkthrough(canvas, scene, { x: 0, y: 0, z: -10 }, { x: 0, y: 0, z: 0 });
        w.jumpTo({ x: 1, y: 1, z: 1 }, { x: 2, y: 2, z: 2 });
        w.jumpTo({ x: 5, y: 1, z: 1 }, { x: 2, y: 0, z: 2 });
        expect(count()).toBeGreaterThan(0);
        expect(scene._beforeRender.length).toBe(1);
        w.dispose();
        expect(count()).toBe(0);
        expect(scene._beforeRender.length).toBe(0);
        w.dispose();
        w.jumpTo({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
        expect(count()).toBe(0);
        expect(scene._beforeRender.length).toBe(0);
    });
});
