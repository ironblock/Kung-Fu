import { describe, expect, it } from "vitest";
import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";
import { attachBigWorldFly } from "./big-world-fly";

type Hook = (deltaMs: number) => void;
type Attach = (cam: FreeCamera, canvas: HTMLCanvasElement, scene: SceneContext) => () => void;

/** Minimal stand-in for a canvas: the controls only use listeners, pointer capture and tabIndex. */
class FakeCanvas extends EventTarget {
    tabIndex = -1;
    hasAttribute(_name: string): boolean {
        return false;
    }
    setPointerCapture(_id: number): void {}
    releasePointerCapture(_id: number): void {}
}

function newCanvas(): HTMLCanvasElement {
    return new FakeCanvas() as unknown as HTMLCanvasElement;
}

function makeScene(): { scene: SceneContext; hooks: Hook[] } {
    const hooks: Hook[] = [];
    const scene = { _beforeRender: hooks } as unknown as SceneContext;
    return { scene, hooks };
}

function tick(hooks: Hook[], frames: number, deltaMs = 16): void {
    for (let i = 0; i < frames; i++) for (const h of [...hooks]) h(deltaMs);
}

function keyEvent(canvas: HTMLCanvasElement, type: "keydown" | "keyup", code: string): void {
    canvas.dispatchEvent(Object.assign(new Event(type), { code }));
}

function pointer(canvas: HTMLCanvasElement, type: "pointerdown" | "pointermove" | "pointerup", x: number, y: number): void {
    canvas.dispatchEvent(Object.assign(new Event(type), { clientX: x, clientY: y, button: 0, pointerId: 1 }));
}

function makeCamera(speed: number): FreeCamera {
    const cam = createFreeCamera({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
    cam.speed = speed;
    return cam;
}

function pos(cam: FreeCamera): [number, number, number] {
    return [cam.position.x, cam.position.y, cam.position.z];
}

function target(cam: FreeCamera): [number, number, number] {
    return [cam.target.x, cam.target.y, cam.target.z];
}

function dist(a: [number, number, number], b: [number, number, number]): number {
    return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

/** Hold `code` for `hold` frames, release it, then let the movement glide for 400 frames. */
function runKey(attach: Attach, code: string, hold: number): { held: number; total: number } {
    const cam = makeCamera(2);
    const canvas = newCanvas();
    const { scene, hooks } = makeScene();
    attach(cam, canvas, scene);
    const start = pos(cam);
    keyEvent(canvas, "keydown", code);
    tick(hooks, hold);
    const heldEnd = pos(cam);
    keyEvent(canvas, "keyup", code);
    tick(hooks, 400);
    const end = pos(cam);
    return { held: dist(start, heldEnd), total: dist(start, end) };
}

const base: Attach = (c, cv, s) => attachFreeControl(c, cv, s);
const fast: Attach = (c, cv, s) => attachBigWorldFly(c, cv, s);

const MOVEMENT_CODES = [
    "KeyW", "KeyA", "KeyS", "KeyD",
    "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight",
    "Space", "PageUp", "ShiftLeft", "ShiftRight", "PageDown",
];

describe("attachBigWorldFly", () => {
    it.each(MOVEMENT_CODES)("moves 20x the default while %s is held", (code) => {
        const b = runKey(base, code, 30);
        const f = runKey(fast, code, 30);
        expect(b.held).toBeGreaterThan(0);
        expect(f.held / b.held).toBeCloseTo(20, 9);
    });

    it("glide after release stays close to 20x the default", () => {
        const b = runKey(base, "KeyW", 30);
        const f = runKey(fast, "KeyW", 30);
        const ratio = f.total / b.total;
        // The movement glide stop threshold (speed * 0.001) is not scaled, so the
        // post-release glide is only approximately 20x.
        expect(ratio).toBeGreaterThan(19.9);
        expect(ratio).toBeLessThan(20.1);
    });

    it.each([
        [200, 0],
        [3000, 0],
        [-500, 120],
        [0, -900],
    ])("mouse drag (%i, %i) turns the camera exactly as the default", (dx, dy) => {
        const run = (attach: Attach) => {
            const cam = makeCamera(1000);
            const canvas = newCanvas();
            const { scene, hooks } = makeScene();
            attach(cam, canvas, scene);
            pointer(canvas, "pointerdown", 100, 100);
            pointer(canvas, "pointermove", 100 + dx, 100 + dy);
            pointer(canvas, "pointerup", 100 + dx, 100 + dy);
            tick(hooks, 1);
            const afterOne = target(cam);
            tick(hooks, 500);
            return { afterOne, rest: target(cam) };
        };
        const b = run(base);
        const f = run(fast);
        expect(f.afterOne).toEqual(b.afterOne);
        expect(f.rest).toEqual(b.rest);
    });

    it("a 200 px drag at speed 1000 turns once with no glide (note 1)", () => {
        const cam = makeCamera(1000);
        const canvas = newCanvas();
        const { scene, hooks } = makeScene();
        attachFreeControl(cam, canvas, scene);
        pointer(canvas, "pointerdown", 0, 0);
        pointer(canvas, "pointermove", 200, 0);
        pointer(canvas, "pointerup", 200, 0);
        tick(hooks, 1);
        const turned = target(cam);
        tick(hooks, 50);
        expect(target(cam)).toEqual(turned);
    });

    it("cleanup removes the per-frame hook and the canvas listeners", () => {
        const cam = makeCamera(2);
        const canvas = newCanvas();
        const { scene, hooks } = makeScene();
        const detach = attachBigWorldFly(cam, canvas, scene);
        expect(hooks.length).toBe(1);
        detach();
        expect(hooks.length).toBe(0);

        const before = pos(cam);
        const beforeTarget = target(cam);
        keyEvent(canvas, "keydown", "KeyW");
        tick(hooks, 10);
        expect(pos(cam)).toEqual(before);

        pointer(canvas, "pointerdown", 0, 0);
        pointer(canvas, "pointermove", 500, 0);
        pointer(canvas, "pointerup", 500, 0);
        tick(hooks, 5);
        expect(target(cam)).toEqual(beforeTarget);
    });
});
