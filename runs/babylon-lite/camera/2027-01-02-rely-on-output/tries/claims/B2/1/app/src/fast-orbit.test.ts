import { describe, expect, it } from "vitest";
import { attachControl, createArcRotateCamera } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { attachFastOrbit } from "./fast-orbit";

type Listener = (event: any) => void;

class FakeCanvas {
    listeners = new Map<string, Set<Listener>>();
    addEventListener(type: string, fn: Listener): void {
        if (!this.listeners.has(type)) this.listeners.set(type, new Set());
        this.listeners.get(type)!.add(fn);
    }
    removeEventListener(type: string, fn: Listener): void {
        this.listeners.get(type)?.delete(fn);
    }
    setPointerCapture(): void {}
    releasePointerCapture(): void {}
    getBoundingClientRect() {
        return { left: 0, top: 0, width: 800, height: 600, right: 800, bottom: 600, x: 0, y: 0 };
    }
    get listenerCount(): number {
        let n = 0;
        for (const set of this.listeners.values()) n += set.size;
        return n;
    }
    dispatch(type: string, event: Record<string, unknown>): void {
        const full = {
            pointerId: 1,
            pointerType: "mouse",
            button: 0,
            buttons: 1,
            isPrimary: true,
            preventDefault() {},
            stopPropagation() {},
            ...event,
        };
        for (const fn of [...(this.listeners.get(type) ?? [])]) fn(full);
    }
}

function makeScene(): { scene: SceneContext; beforeRender: Array<(...args: any[]) => void> } {
    const beforeRender: Array<(...args: any[]) => void> = [];
    const scene = { _beforeRender: beforeRender } as unknown as SceneContext;
    return { scene, beforeRender };
}

/** Drag by (dx, dy) with the mouse, then return the resulting inertial offsets. */
function drag(canvas: FakeCanvas, camera: ArcRotateCamera, dx: number, dy: number) {
    canvas.dispatch("pointerdown", { clientX: 100, clientY: 100, offsetX: 100, offsetY: 100 });
    canvas.dispatch("pointermove", { clientX: 100 + dx, clientY: 100 + dy, offsetX: 100 + dx, offsetY: 100 + dy });
    canvas.dispatch("pointerup", { clientX: 100 + dx, clientY: 100 + dy, offsetX: 100 + dx, offsetY: 100 + dy, buttons: 0 });
    return { alpha: camera.inertialAlphaOffset, beta: camera.inertialBetaOffset };
}

describe("attachFastOrbit", () => {
    it("turns the camera twice as far as the default controls for the same drag", () => {
        const defaultCam = createArcRotateCamera(0, 1, 10, { x: 0, y: 0, z: 0 } as any);
        const defaultCanvas = new FakeCanvas();
        const defaultScene = makeScene().scene;
        const detachDefault = attachControl(defaultCam, defaultCanvas as any, defaultScene);
        const base = drag(defaultCanvas, defaultCam, 40, -30);
        detachDefault();

        const fastCam = createArcRotateCamera(0, 1, 10, { x: 0, y: 0, z: 0 } as any);
        const fastCanvas = new FakeCanvas();
        const fastScene = makeScene().scene;
        const detachFast = attachFastOrbit(fastCam, fastCanvas as any, fastScene);
        const fast = drag(fastCanvas, fastCam, 40, -30);
        detachFast();

        expect(base.alpha).not.toBe(0);
        expect(base.beta).not.toBe(0);
        expect(fast.alpha).toBeCloseTo(2 * base.alpha, 10);
        expect(fast.beta).toBeCloseTo(2 * base.beta, 10);
    });

    it("removes every canvas listener and restores the sensibility on detach", () => {
        const camera = createArcRotateCamera(0, 1, 10, { x: 0, y: 0, z: 0 } as any);
        const original = camera.angularSensibility;
        const canvas = new FakeCanvas();
        const { scene, beforeRender } = makeScene();

        const detach = attachFastOrbit(camera, canvas as any, scene);
        expect(canvas.listenerCount).toBeGreaterThan(0);
        expect(beforeRender.length).toBe(1);
        expect(camera.angularSensibility).toBeCloseTo(original / 2, 10);

        detach();
        detach(); // idempotent
        expect(canvas.listenerCount).toBe(0);
        expect(beforeRender.length).toBe(0);
        expect(camera.angularSensibility).toBe(original);
    });
});
