import { describe, expect, it } from "vitest";
import { attachControl, createArcRotateCamera } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { attachFastOrbit } from "./fast-orbit";

type Listener = (e: any) => void;

class FakeCanvas {
    listeners: { type: string; handler: Listener; options?: unknown }[] = [];
    addEventListener(type: string, handler: Listener, options?: unknown) {
        this.listeners.push({ type, handler, options });
    }
    removeEventListener(type: string, handler: Listener) {
        this.listeners = this.listeners.filter((l) => !(l.type === type && l.handler === handler));
    }
    setPointerCapture() {}
    releasePointerCapture() {}
    send(type: string, event: Record<string, unknown>) {
        for (const l of [...this.listeners]) if (l.type === type) l.handler(event);
    }
}

function makeScene() {
    return { _beforeRender: [] as (() => void)[] };
}

function runFrames(scene: ReturnType<typeof makeScene>, n: number) {
    for (let i = 0; i < n; i++) for (const fn of [...scene._beforeRender]) fn();
}

function makeCamera(): ArcRotateCamera {
    return createArcRotateCamera(0.5, 1.0, 10, { x: 0, y: 0, z: 0 });
}

type Attach = (camera: ArcRotateCamera, canvas: HTMLCanvasElement, scene: SceneContext) => () => void;

/** Run one scripted interaction and return the camera's final state. */
function script(
    attach: Attach,
    steps: (canvas: FakeCanvas, scene: ReturnType<typeof makeScene>) => void,
) {
    const camera = makeCamera();
    const canvas = new FakeCanvas();
    const scene = makeScene();
    const detach = attach(camera, canvas as unknown as HTMLCanvasElement, scene as unknown as SceneContext);
    steps(canvas, scene);
    runFrames(scene, 600);
    const result = { alpha: camera.alpha, beta: camera.beta, radius: camera.radius, tx: camera.target.x, ty: camera.target.y, tz: camera.target.z };
    detach();
    return result;
}

const library: Attach = (camera, canvas, scene) => attachControl(camera, canvas, scene);
const fast: Attach = (camera, canvas, scene) => attachFastOrbit(camera, canvas, scene);

function mouseDrag(canvas: FakeCanvas, button: number, pointerType: string, moves: [number, number][]) {
    let x = 200;
    let y = 200;
    canvas.send("pointerdown", { pointerId: 1, button, pointerType, clientX: x, clientY: y });
    for (const [dx, dy] of moves) {
        x += dx;
        y += dy;
        canvas.send("pointermove", { pointerId: 1, clientX: x, clientY: y });
    }
    canvas.send("pointerup", { pointerId: 1, button, pointerType, clientX: x, clientY: y });
}

const MOVES: [number, number][] = [
    [12, -7],
    [30, 4],
    [-5, 18],
    [44, -22],
    [9, 9],
];

describe("attachFastOrbit", () => {
    it("turns the camera twice as far during a mouse drag, with the glide", () => {
        const base = script(library, (c, s) => mouseDrag(c, 0, "mouse", MOVES));
        const fastRes = script(fast, (c, s) => mouseDrag(c, 0, "mouse", MOVES));

        const dAlphaBase = base.alpha - 0.5;
        const dBetaBase = base.beta - 1.0;
        expect(Math.abs(dAlphaBase)).toBeGreaterThan(0.01);
        expect(Math.abs(dBetaBase)).toBeGreaterThan(0.01);

        expect(Math.abs(fastRes.alpha - 0.5 - 2 * dAlphaBase)).toBeLessThan(1e-9);
        expect(Math.abs(fastRes.beta - 1.0 - 2 * dBetaBase)).toBeLessThan(1e-9);
    });

    it("doubles the immediate step of a single move", () => {
        const one = (attach: Attach) => {
            const camera = makeCamera();
            const canvas = new FakeCanvas();
            const scene = makeScene();
            attach(camera, canvas as unknown as HTMLCanvasElement, scene as unknown as SceneContext);
            mouseDrag(canvas, 0, "mouse", [[50, 30]]);
            runFrames(scene, 1);
            return { a: camera.alpha - 0.5, b: camera.beta - 1.0 };
        };
        const b = one(library);
        const f = one(fast);
        expect(f.a).toBeCloseTo(2 * b.a, 9);
        expect(f.b).toBeCloseTo(2 * b.b, 9);
    });

    it("leaves wheel zoom exactly as the library does it", () => {
        const wheel = (c: FakeCanvas) => {
            c.send("wheel", { deltaY: 120, preventDefault() {} });
            c.send("wheel", { deltaY: -40, preventDefault() {} });
        };
        expect(script(fast, (c) => wheel(c))).toEqual(script(library, (c) => wheel(c)));
    });

    it("leaves right-button panning exactly as the library does it", () => {
        const pan = (c: FakeCanvas) => mouseDrag(c, 2, "mouse", MOVES);
        expect(script(fast, (c) => pan(c))).toEqual(script(library, (c) => pan(c)));
    });

    it("doubles one-finger touch rotation", () => {
        const touch = (c: FakeCanvas) => mouseDrag(c, 0, "touch", [[20, 10], [-8, 12]]);
        const b = script(library, (c) => touch(c));
        const f = script(fast, (c) => touch(c));
        expect(Math.abs(f.alpha - 0.5 - 2 * (b.alpha - 0.5))).toBeLessThan(1e-9);
        expect(Math.abs(f.beta - 1.0 - 2 * (b.beta - 1.0))).toBeLessThan(1e-9);
    });

    it("removes its listeners and its per-frame hook on cleanup", () => {
        const camera = makeCamera();
        const canvas = new FakeCanvas();
        const scene = makeScene();
        const detach = attachFastOrbit(camera, canvas as unknown as HTMLCanvasElement, scene as unknown as SceneContext);
        expect(canvas.listeners.length).toBeGreaterThan(0);
        expect(scene._beforeRender.length).toBe(1);
        detach();
        expect(canvas.listeners.length).toBe(0);
        expect(scene._beforeRender.length).toBe(0);
        detach(); // idempotent
        expect(scene._beforeRender.length).toBe(0);
    });
});
