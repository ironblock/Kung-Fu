import { describe, expect, it } from "vitest";
import type { SceneContext } from "@babylonjs/lite";
import { createWalkthrough } from "./walkthrough";

type Listener = (e: Event) => void;

/** Minimal canvas: the controls only use listeners, pointer capture and tabIndex. */
class FakeCanvas extends EventTarget {
    tabIndex = -1;
    setPointerCapture(_id: number): void {}
    releasePointerCapture(_id: number): void {}
    hasAttribute(_name: string): boolean {
        return false;
    }
}

function makeCanvas(): FakeCanvas {
    const canvas = new FakeCanvas();
    const counts: Record<string, number> = {};
    const add = canvas.addEventListener.bind(canvas);
    const remove = canvas.removeEventListener.bind(canvas);
    canvas.addEventListener = (type: string, l: Listener | null, o?: boolean | AddEventListenerOptions) => {
        counts[type] = (counts[type] ?? 0) + 1;
        add(type, l as EventListener, o);
    };
    canvas.removeEventListener = (type: string, l: Listener | null, o?: boolean | EventListenerOptions) => {
        counts[type] = (counts[type] ?? 0) - 1;
        remove(type, l as EventListener, o);
    };
    (canvas as unknown as { _counts: Record<string, number> })._counts = counts;
    return canvas;
}

function makeScene() {
    const scene = { camera: null, _beforeRender: [] as Array<(dt: number) => void> };
    return scene;
}

function key(canvas: EventTarget, type: "keydown" | "keyup", code: string) {
    const e = new Event(type);
    Object.assign(e, { code });
    canvas.dispatchEvent(e);
}

function pointer(canvas: EventTarget, type: string, clientX: number, clientY: number) {
    const e = new Event(type);
    Object.assign(e, { button: 0, pointerId: 1, clientX, clientY });
    canvas.dispatchEvent(e);
}

function unitDir(cam: { position: { x: number; y: number; z: number }; target: { x: number; y: number; z: number } }) {
    const x = cam.target.x - cam.position.x;
    const y = cam.target.y - cam.position.y;
    const z = cam.target.z - cam.position.z;
    const len = Math.hypot(x, y, z);
    return { x: x / len, y: y / len, z: z / len };
}

function frames(scene: { _beforeRender: Array<(dt: number) => void> }, n: number) {
    for (let i = 0; i < n; i++) for (const cb of [...scene._beforeRender]) cb(16);
}

const eye0 = { x: 0, y: 2, z: -10 };
const target0 = { x: 0, y: 2, z: 0 };

describe("createWalkthrough", () => {
    it("creates the camera at eye looking at target and makes it the scene camera", () => {
        const canvas = makeCanvas();
        const scene = makeScene();
        const wt = createWalkthrough(canvas as unknown as HTMLCanvasElement, scene as unknown as SceneContext, eye0, target0);
        expect(scene.camera).toBe(wt.camera);
        expect(wt.camera.position.x).toBeCloseTo(0);
        expect(wt.camera.position.y).toBeCloseTo(2);
        expect(wt.camera.position.z).toBeCloseTo(-10);
        expect(wt.camera.target.z).toBeCloseTo(0);
        wt.dispose();
    });

    it("jumpTo moves the viewer to the new eye and target", () => {
        const canvas = makeCanvas();
        const scene = makeScene();
        const wt = createWalkthrough(canvas as unknown as HTMLCanvasElement, scene as unknown as SceneContext, eye0, target0);
        wt.jumpTo({ x: 5, y: 1, z: 3 }, { x: 5, y: 1, z: 13 });
        expect(wt.camera.position.x).toBeCloseTo(5);
        expect(wt.camera.position.y).toBeCloseTo(1);
        expect(wt.camera.position.z).toBeCloseTo(3);
        expect(wt.camera.target.x).toBeCloseTo(5);
        expect(wt.camera.target.z).toBeCloseTo(13);
        wt.dispose();
    });

    it("W after jumpTo flies toward the new target, not the old view", () => {
        const canvas = makeCanvas();
        const scene = makeScene();
        const wt = createWalkthrough(canvas as unknown as HTMLCanvasElement, scene as unknown as SceneContext, eye0, target0);
        // New view looks along +X and slightly down.
        const eye = { x: 0, y: 5, z: 0 };
        const target = { x: 10, y: 3, z: 0 };
        wt.jumpTo(eye, target);
        key(canvas, "keydown", "KeyW");
        frames(scene, 30);
        key(canvas, "keyup", "KeyW");
        frames(scene, 200); // let momentum decay fully

        const p = wt.camera.position;
        expect(p.x).toBeGreaterThan(1);
        expect(Math.abs(p.z)).toBeLessThan(1e-3);
        // Moves in the direction eye -> target: y falls as x rises.
        const ratio = (p.y - eye.y) / (p.x - eye.x);
        expect(ratio).toBeCloseTo((target.y - eye.y) / (target.x - eye.x), 3);
        wt.dispose();
    });

    it("a small drag after jumpTo turns the view a little from the new view", () => {
        const canvas = makeCanvas();
        const scene = makeScene();
        const wt = createWalkthrough(canvas as unknown as HTMLCanvasElement, scene as unknown as SceneContext, eye0, target0);
        const eye = { x: 0, y: 0, z: 0 };
        const target = { x: 0, y: 0, z: 10 };
        wt.jumpTo(eye, target);
        // Compare view directions: the library re-places target one unit ahead of
        // the eye whenever the view turns, so the raw target distance is not stable.
        const dirBefore = unitDir(wt.camera);

        pointer(canvas, "pointerdown", 100, 100);
        pointer(canvas, "pointermove", 110, 100); // 10px horizontal drag
        pointer(canvas, "pointerup", 110, 100);
        frames(scene, 1);

        // Still at the eye: a drag does not translate the viewer.
        expect(wt.camera.position.x).toBeCloseTo(0);
        expect(wt.camera.position.z).toBeCloseTo(0);
        // The view turned, but only a little (10px / 2000 sensitivity = 0.005 rad).
        const dirAfter = unitDir(wt.camera);
        const turn = Math.acos(Math.min(1, dirBefore.x * dirAfter.x + dirBefore.y * dirAfter.y + dirBefore.z * dirAfter.z));
        expect(turn).toBeGreaterThan(1e-4);
        expect(turn).toBeLessThan(0.05);
        wt.dispose();
    });

    it("jumpTo clears in-flight momentum so the old flight does not carry over", () => {
        const canvas = makeCanvas();
        const scene = makeScene();
        const wt = createWalkthrough(canvas as unknown as HTMLCanvasElement, scene as unknown as SceneContext, eye0, target0);
        key(canvas, "keydown", "KeyW");
        frames(scene, 20);
        key(canvas, "keyup", "KeyW");
        // Momentum is still non-zero right after releasing W.
        const eye = { x: 50, y: 0, z: 50 };
        const target = { x: 50, y: 0, z: 60 };
        wt.jumpTo(eye, target);
        frames(scene, 200);
        expect(wt.camera.position.x).toBeCloseTo(50, 6);
        expect(wt.camera.position.z).toBeCloseTo(50, 6);
        wt.dispose();
    });

    it("dispose removes canvas listeners and the per-frame hook", () => {
        const canvas = makeCanvas();
        const scene = makeScene();
        const wt = createWalkthrough(canvas as unknown as HTMLCanvasElement, scene as unknown as SceneContext, eye0, target0);
        const counts = (canvas as unknown as { _counts: Record<string, number> })._counts;
        expect(scene._beforeRender.length).toBe(1);
        expect(counts.keydown).toBe(1);

        wt.dispose();
        expect(scene._beforeRender.length).toBe(0);
        expect(counts.keydown).toBe(0);
        expect(counts.pointerdown).toBe(0);

        const before = wt.camera.position.z;
        key(canvas, "keydown", "KeyW");
        frames(scene, 10);
        expect(wt.camera.position.z).toBe(before);
    });

    it("jumpTo after a jump keeps a single set of controls (no leaked hooks)", () => {
        const canvas = makeCanvas();
        const scene = makeScene();
        const wt = createWalkthrough(canvas as unknown as HTMLCanvasElement, scene as unknown as SceneContext, eye0, target0);
        for (let i = 0; i < 5; i++) wt.jumpTo({ x: i, y: 0, z: 0 }, { x: i, y: 0, z: 1 });
        const counts = (canvas as unknown as { _counts: Record<string, number> })._counts;
        expect(scene._beforeRender.length).toBe(1);
        expect(counts.keydown).toBe(1);
        wt.dispose();
        expect(scene._beforeRender.length).toBe(0);
        expect(counts.keydown).toBe(0);
    });
});
