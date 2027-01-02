import { describe, expect, it } from "vitest";
import { attachControl } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { attachFastOrbit } from "./fast-orbit";

type Listener = (e: unknown) => void;

class FakeCanvas {
    listeners = new Map<string, Set<Listener>>();
    added = 0;
    removed = 0;

    addEventListener(type: string, fn: Listener): void {
        let set = this.listeners.get(type);
        if (!set) {
            set = new Set();
            this.listeners.set(type, set);
        }
        set.add(fn);
        this.added++;
    }

    removeEventListener(type: string, fn: Listener): void {
        this.listeners.get(type)?.delete(fn);
        this.removed++;
    }

    setPointerCapture(): void {}
    releasePointerCapture(): void {}

    dispatch(type: string, event: object): void {
        for (const fn of [...(this.listeners.get(type) ?? [])]) fn(event);
    }

    listenerCount(): number {
        let n = 0;
        for (const set of this.listeners.values()) n += set.size;
        return n;
    }
}

function makeCamera(): ArcRotateCamera {
    return {
        alpha: 0.5,
        beta: 1.2,
        radius: 5,
        target: { x: 0, y: 0, z: 0 },
        inertia: 0.9,
        panningInertia: 0.9,
        angularSensibility: 1000,
        panningSensibility: 50,
        wheelPrecision: 3,
        inertialAlphaOffset: 0,
        inertialBetaOffset: 0,
        inertialRadiusOffset: 0,
        inertialPanningX: 0,
        inertialPanningY: 0,
    } as unknown as ArcRotateCamera;
}

function makeScene(): SceneContext & { _beforeRender: Array<(dt: number) => void> } {
    return { _beforeRender: [] } as unknown as SceneContext & { _beforeRender: Array<(dt: number) => void> };
}

function runFrames(scene: { _beforeRender: Array<(dt: number) => void> }, frames: number): void {
    for (let i = 0; i < frames; i++) {
        for (const hook of [...scene._beforeRender]) hook(16);
    }
}

/** Drag by (dx, dy) with the primary mouse button, release, then let the glide run out. */
function drag(
    attach: (camera: ArcRotateCamera, canvas: HTMLCanvasElement, scene: SceneContext) => () => void,
    dx: number,
    dy: number,
): { alpha: number; beta: number } {
    const camera = makeCamera();
    const canvas = new FakeCanvas();
    const scene = makeScene();
    attach(camera, canvas as unknown as HTMLCanvasElement, scene);

    canvas.dispatch("pointerdown", { button: 0, pointerType: "mouse", pointerId: 1, clientX: 100, clientY: 100 });
    canvas.dispatch("pointermove", { pointerId: 1, clientX: 100 + dx, clientY: 100 + dy });
    canvas.dispatch("pointerup", { pointerId: 1, button: 0, pointerType: "mouse", clientX: 100 + dx, clientY: 100 + dy });
    runFrames(scene, 200);

    return { alpha: camera.alpha, beta: camera.beta };
}

describe("attachFastOrbit", () => {
    const defaultControls = (camera: ArcRotateCamera, canvas: HTMLCanvasElement, scene: SceneContext) =>
        attachControl(camera, canvas, scene);

    it("turns alpha twice as far as the default controls, including the glide", () => {
        const base = drag(defaultControls, 60, 0);
        const fast = drag(attachFastOrbit, 60, 0);
        expect(Math.abs(base.alpha - 0.5)).toBeGreaterThan(0.01);
        expect(fast.alpha - 0.5).toBeCloseTo(2 * (base.alpha - 0.5), 9);
        expect(fast.beta).toBeCloseTo(base.beta, 12);
    });

    it("turns beta twice as far as the default controls, including the glide", () => {
        const base = drag(defaultControls, 0, 30);
        const fast = drag(attachFastOrbit, 0, 30);
        expect(Math.abs(base.beta - 1.2)).toBeGreaterThan(0.01);
        expect(fast.beta - 1.2).toBeCloseTo(2 * (base.beta - 1.2), 9);
        expect(fast.alpha).toBeCloseTo(base.alpha, 12);
    });

    it("removes its canvas listeners and per-frame hooks on cleanup", () => {
        const camera = makeCamera();
        const canvas = new FakeCanvas();
        const scene = makeScene();
        const detach = attachFastOrbit(camera, canvas as unknown as HTMLCanvasElement, scene);
        expect(canvas.listenerCount()).toBeGreaterThan(0);
        expect(scene._beforeRender.length).toBeGreaterThan(0);

        detach();
        detach(); // idempotent
        expect(canvas.listenerCount()).toBe(0);
        expect(canvas.added).toBe(canvas.removed);
        expect(scene._beforeRender.length).toBe(0);
    });
});
