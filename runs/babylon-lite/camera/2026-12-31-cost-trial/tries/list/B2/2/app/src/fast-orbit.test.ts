import { describe, expect, it } from "vitest";
import { attachControl, createArcRotateCamera } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { attachFastOrbit } from "./fast-orbit";

class FakeCanvas extends EventTarget {
    listenerCount = 0;
    addEventListener(type: string, listener: EventListenerOrEventListenerObject | null, options?: boolean | AddEventListenerOptions): void {
        super.addEventListener(type, listener, options);
        this.listenerCount++;
    }
    removeEventListener(type: string, listener: EventListenerOrEventListenerObject | null, options?: boolean | EventListenerOptions): void {
        super.removeEventListener(type, listener, options);
        this.listenerCount--;
    }
    setPointerCapture(): void {}
    releasePointerCapture(): void {}
}

function makeScene(): { scene: SceneContext; hooks: Array<(dt: number) => void> } {
    const hooks: Array<(dt: number) => void> = [];
    return { scene: { _beforeRender: hooks } as unknown as SceneContext, hooks };
}

function pointer(canvas: FakeCanvas, type: string, props: Record<string, unknown>): void {
    const e = new Event(type, { cancelable: true });
    Object.assign(e, { button: 0, buttons: 0, clientX: 0, clientY: 0, pointerId: 1, pointerType: "mouse" }, props);
    canvas.dispatchEvent(e);
}

function runFrames(hooks: Array<(dt: number) => void>, n: number): void {
    for (let i = 0; i < n; i++) for (const h of [...hooks]) h(16);
}

function makeCamera(): ArcRotateCamera {
    return createArcRotateCamera(0.3, Math.PI / 2.5, 10, { x: 0, y: 0, z: 0 });
}

/** Drive one gesture through a given attach function; return the pose change. */
function gesture(
    attach: (cam: ArcRotateCamera, canvas: HTMLCanvasElement, scene: SceneContext) => () => void,
    steps: Array<{ type: string; props: Record<string, unknown> }>,
    frames: number,
) {
    const canvas = new FakeCanvas();
    const { scene, hooks } = makeScene();
    const cam = makeCamera();
    const start = { alpha: cam.alpha, beta: cam.beta, radius: cam.radius, x: cam.target.x, y: cam.target.y, z: cam.target.z };
    const detach = attach(cam, canvas as unknown as HTMLCanvasElement, scene);
    for (const s of steps) pointer(canvas, s.type, s.props);
    runFrames(hooks, frames);
    detach();
    return {
        dAlpha: cam.alpha - start.alpha,
        dBeta: cam.beta - start.beta,
        radius: cam.radius,
        target: { x: cam.target.x, y: cam.target.y, z: cam.target.z },
        canvas,
        hooks,
    };
}

const libraryAttach = (cam: ArcRotateCamera, canvas: HTMLCanvasElement, scene: SceneContext) => attachControl(cam, canvas, scene);

const drag = (dx: number, dy: number) => [
    { type: "pointerdown", props: { clientX: 0, clientY: 0 } },
    { type: "pointermove", props: { clientX: dx, clientY: dy } },
    { type: "pointerup", props: { clientX: dx, clientY: dy } },
];

describe("attachFastOrbit", () => {
    it.each([
        ["small horizontal", 1, 0],
        ["large horizontal", 300, 0],
        ["vertical", 0, 80],
        ["diagonal", 120, -60],
    ])("doubles the library's rotation including the glide (%s)", (_name, dx, dy) => {
        const base = gesture(libraryAttach, drag(dx, dy), 300);
        const fast = gesture(attachFastOrbit, drag(dx, dy), 300);
        expect(fast.dAlpha).toBeCloseTo(2 * base.dAlpha, 10);
        expect(fast.dBeta).toBeCloseTo(2 * base.dBeta, 10);
    });

    it("matches the library for touch drags", () => {
        const touch = (type: string, x: number, y: number) => ({ type, props: { clientX: x, clientY: y, pointerType: "touch" } });
        const steps = [touch("pointerdown", 0, 0), touch("pointermove", 150, 40), touch("pointerup", 150, 40)];
        const base = gesture(libraryAttach, steps, 300);
        const fast = gesture(attachFastOrbit, steps, 300);
        expect(fast.dAlpha).toBeCloseTo(2 * base.dAlpha, 10);
        expect(fast.dBeta).toBeCloseTo(2 * base.dBeta, 10);
    });

    it("leaves wheel zoom exactly as the library does it", () => {
        const wheel = [{ type: "wheel", props: { deltaY: 120 } }];
        const base = gesture(libraryAttach, wheel, 120);
        const fast = gesture(attachFastOrbit, wheel, 120);
        expect(fast.radius).toBe(base.radius);
    });

    it("leaves right-button pan exactly as the library does it", () => {
        const pan = [
            { type: "pointerdown", props: { button: 2, buttons: 2, clientX: 0, clientY: 0 } },
            { type: "pointermove", props: { button: 2, buttons: 2, clientX: 70, clientY: 30 } },
            { type: "pointerup", props: { button: 2, buttons: 0, clientX: 70, clientY: 30 } },
        ];
        const base = gesture(libraryAttach, pan, 200);
        const fast = gesture(attachFastOrbit, pan, 200);
        expect(fast.target).toEqual(base.target);
    });

    it("removes every canvas listener and every per-frame hook on cleanup", () => {
        const canvas = new FakeCanvas();
        const { scene, hooks } = makeScene();
        const cam = makeCamera();
        const detach = attachFastOrbit(cam, canvas as unknown as HTMLCanvasElement, scene);
        expect(canvas.listenerCount).toBeGreaterThan(0);
        expect(hooks.length).toBeGreaterThan(0);
        detach();
        detach(); // idempotent
        expect(canvas.listenerCount).toBe(0);
        expect(hooks.length).toBe(0);
    });
});
