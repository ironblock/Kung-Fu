import { describe, expect, it } from "vitest";
import { attachControl, createArcRotateCamera } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { attachFastOrbit } from "./fast-orbit";

type Handler = (event: Record<string, unknown>) => void;

/** Minimal canvas: records listeners and lets the test fire events at them. */
class FakeCanvas {
    private readonly handlers = new Map<string, Set<Handler>>();

    addEventListener(type: string, handler: Handler): void {
        let set = this.handlers.get(type);
        if (!set) {
            set = new Set();
            this.handlers.set(type, set);
        }
        set.add(handler);
    }

    removeEventListener(type: string, handler: Handler): void {
        this.handlers.get(type)?.delete(handler);
    }

    setPointerCapture(): void {}
    releasePointerCapture(): void {}

    listenerCount(): number {
        let total = 0;
        for (const set of this.handlers.values()) total += set.size;
        return total;
    }

    fire(type: string, event: Record<string, unknown>): void {
        for (const handler of [...(this.handlers.get(type) ?? [])]) {
            handler({ preventDefault() {}, ...event });
        }
    }
}

type Hook = (deltaMs: number) => void;

function makeScene(): { scene: SceneContext; hooks: Hook[] } {
    const hooks: Hook[] = [];
    return { scene: { _beforeRender: hooks } as unknown as SceneContext, hooks };
}

function runFrames(hooks: Hook[], count: number): void {
    for (let i = 0; i < count; i++) {
        for (const hook of [...hooks]) hook(16);
    }
}

type Attach = (camera: ArcRotateCamera, canvas: FakeCanvas, scene: SceneContext) => () => void;

const attachDefault: Attach = (camera, canvas, scene) => attachControl(camera, canvas as unknown as HTMLCanvasElement, scene);
const attachFast: Attach = (camera, canvas, scene) => attachFastOrbit(camera, canvas as unknown as HTMLCanvasElement, scene);

const START_ALPHA = 0.5;
const START_BETA = 1.2;

function drag(attach: Attach) {
    const camera = createArcRotateCamera(START_ALPHA, START_BETA, 10, { x: 0, y: 0, z: 0 });
    const canvas = new FakeCanvas();
    const { scene, hooks } = makeScene();
    attach(camera, canvas, scene);
    const pointer = { pointerId: 1, button: 0, pointerType: "mouse" };
    canvas.fire("pointerdown", { ...pointer, clientX: 100, clientY: 100 });
    canvas.fire("pointermove", { ...pointer, clientX: 130, clientY: 88 });
    canvas.fire("pointerup", { ...pointer, clientX: 130, clientY: 88 });
    runFrames(hooks, 300);
    return { camera, canvas, scene, hooks };
}

describe("attachFastOrbit", () => {
    it("turns the camera twice as far as the default controls, glide included", () => {
        const base = drag(attachDefault);
        const fast = drag(attachFast);

        const baseAlpha = base.camera.alpha - START_ALPHA;
        const baseBeta = base.camera.beta - START_BETA;
        expect(Math.abs(baseAlpha)).toBeGreaterThan(0.01);
        expect(Math.abs(baseBeta)).toBeGreaterThan(0.01);

        expect((fast.camera.alpha - START_ALPHA) / baseAlpha).toBeCloseTo(2, 9);
        expect((fast.camera.beta - START_BETA) / baseBeta).toBeCloseTo(2, 9);
    });

    it("leaves wheel zoom exactly as the default", () => {
        const radiusAfterWheel = (attach: Attach): number => {
            const camera = createArcRotateCamera(START_ALPHA, START_BETA, 10, { x: 0, y: 0, z: 0 });
            const canvas = new FakeCanvas();
            const { scene, hooks } = makeScene();
            attach(camera, canvas, scene);
            canvas.fire("wheel", { deltaY: 120 });
            runFrames(hooks, 300);
            return camera.radius;
        };
        expect(radiusAfterWheel(attachFast)).toBe(radiusAfterWheel(attachDefault));
    });

    it("removes its canvas listeners and its per-frame hooks on cleanup", () => {
        const camera = createArcRotateCamera(START_ALPHA, START_BETA, 10, { x: 0, y: 0, z: 0 });
        const canvas = new FakeCanvas();
        const { scene, hooks } = makeScene();
        const detach = attachFastOrbit(camera, canvas as unknown as HTMLCanvasElement, scene);
        expect(canvas.listenerCount()).toBeGreaterThan(0);
        expect(hooks.length).toBeGreaterThan(0);

        detach();
        detach();
        expect(canvas.listenerCount()).toBe(0);
        expect(hooks.length).toBe(0);
    });
});
