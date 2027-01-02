import { describe, expect, it } from "vitest";
import { attachControl, createArcRotateCamera } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { attachFastOrbit } from "./fast-orbit";

type Handler = (e: any) => void;

/** Minimal canvas stand-in that records listeners so tests can count and fire them. */
class FakeCanvas {
    listeners = new Map<string, Set<Handler>>();
    addEventListener(type: string, handler: Handler): void {
        if (!this.listeners.has(type)) this.listeners.set(type, new Set());
        this.listeners.get(type)!.add(handler);
    }
    removeEventListener(type: string, handler: Handler): void {
        this.listeners.get(type)?.delete(handler);
    }
    setPointerCapture(): void {}
    releasePointerCapture(): void {}
    count(): number {
        let n = 0;
        for (const set of this.listeners.values()) n += set.size;
        return n;
    }
    fire(type: string, e: Record<string, unknown>): void {
        for (const h of [...(this.listeners.get(type) ?? [])]) h(e);
    }
}

function makeScene(): { scene: SceneContext; frames: () => void; hooks: () => number } {
    const hooks: Array<() => void> = [];
    const scene = { _beforeRender: hooks } as unknown as SceneContext;
    return {
        scene,
        frames: () => {
            for (const h of [...hooks]) h();
        },
        hooks: () => hooks.length,
    };
}

function makeCamera(): ArcRotateCamera {
    return createArcRotateCamera(0.5, 1.0, 10, { x: 0, y: 0, z: 0 });
}

function drag(canvas: FakeCanvas, from: [number, number], to: [number, number]): void {
    canvas.fire("pointerdown", { pointerId: 1, button: 0, pointerType: "mouse", clientX: from[0], clientY: from[1] });
    canvas.fire("pointermove", { pointerId: 1, button: 0, pointerType: "mouse", clientX: to[0], clientY: to[1] });
    canvas.fire("pointerup", { pointerId: 1, button: 0, pointerType: "mouse", clientX: to[0], clientY: to[1] });
}

describe("attachFastOrbit", () => {
    it("turns the camera exactly twice as far as the default controls, drag and glide included", () => {
        const defaultCam = makeCamera();
        const fastCam = makeCamera();
        const defaultCanvas = new FakeCanvas();
        const fastCanvas = new FakeCanvas();
        const defaultScene = makeScene();
        const fastScene = makeScene();

        const detachDefault = attachControl(defaultCam, defaultCanvas as unknown as HTMLCanvasElement, defaultScene.scene);
        const detachFast = attachFastOrbit(fastCam, fastCanvas as unknown as HTMLCanvasElement, fastScene.scene);

        // Same mouse movement on both: right/down and left/up combined.
        drag(defaultCanvas, [100, 100], [160, 130]);
        drag(fastCanvas, [100, 100], [160, 130]);

        // Immediate (pre-glide) response comes from the first frame after release.
        // Check every frame of the glide while both are still moving.
        const startA = [defaultCam.alpha, defaultCam.beta];
        const startF = [fastCam.alpha, fastCam.beta];
        for (let i = 0; i < 5; i++) {
            const da0 = defaultCam.alpha, db0 = defaultCam.beta;
            const fa0 = fastCam.alpha, fb0 = fastCam.beta;
            defaultScene.frames();
            fastScene.frames();
            const dA = defaultCam.alpha - da0;
            const dB = defaultCam.beta - db0;
            const fA = fastCam.alpha - fa0;
            const fB = fastCam.beta - fb0;
            expect(Math.abs(dA)).toBeGreaterThan(1e-6);
            expect(fA).toBeCloseTo(2 * dA, 12);
            expect(fB).toBeCloseTo(2 * dB, 12);
        }
        expect(startA).not.toEqual([defaultCam.alpha, defaultCam.beta]);
        expect(startF).not.toEqual([fastCam.alpha, fastCam.beta]);

        // Run the glide to rest on both; totals should still be ~2x.
        for (let i = 0; i < 500; i++) {
            defaultScene.frames();
            fastScene.frames();
        }
        const totalA = defaultCam.alpha - startA[0];
        const totalF = fastCam.alpha - startF[0];
        expect(totalF).toBeCloseTo(2 * totalA, 10);
        expect(fastCam.beta - startF[1]).toBeCloseTo(2 * (defaultCam.beta - startA[1]), 10);
        expect(fastCam.inertialAlphaOffset).toBe(0);
        expect(fastCam.inertialBetaOffset).toBe(0);

        detachDefault();
        detachFast();
    });

    it.each([
        ["small horizontal", [100, 100], [103, 100]],
        ["vertical only", [100, 100], [100, 20]],
        ["large diagonal", [100, 100], [400, 500]],
    ] as const)("matches 2x for a %s drag, glide included", (_name, from, to) => {
        const defaultCam = makeCamera();
        const fastCam = makeCamera();
        const defaultCanvas = new FakeCanvas();
        const fastCanvas = new FakeCanvas();
        const defaultScene = makeScene();
        const fastScene = makeScene();
        const detachDefault = attachControl(defaultCam, defaultCanvas as unknown as HTMLCanvasElement, defaultScene.scene);
        const detachFast = attachFastOrbit(fastCam, fastCanvas as unknown as HTMLCanvasElement, fastScene.scene);

        const a0 = [defaultCam.alpha, defaultCam.beta];
        const f0 = [fastCam.alpha, fastCam.beta];
        drag(defaultCanvas, from, to);
        drag(fastCanvas, from, to);
        for (let i = 0; i < 500; i++) {
            defaultScene.frames();
            fastScene.frames();
        }
        expect(fastCam.alpha - f0[0]).toBeCloseTo(2 * (defaultCam.alpha - a0[0]), 10);
        expect(fastCam.beta - f0[1]).toBeCloseTo(2 * (defaultCam.beta - a0[1]), 10);

        detachDefault();
        detachFast();
    });

    it("leaves wheel zoom exactly as the default controls do", () => {
        const defaultCam = makeCamera();
        const fastCam = makeCamera();
        const defaultCanvas = new FakeCanvas();
        const fastCanvas = new FakeCanvas();
        const defaultScene = makeScene();
        const fastScene = makeScene();
        const detachDefault = attachControl(defaultCam, defaultCanvas as unknown as HTMLCanvasElement, defaultScene.scene);
        const detachFast = attachFastOrbit(fastCam, fastCanvas as unknown as HTMLCanvasElement, fastScene.scene);

        const wheel = { deltaY: 120, preventDefault: () => {} };
        defaultCanvas.fire("wheel", wheel);
        fastCanvas.fire("wheel", wheel);
        expect(fastCam.inertialRadiusOffset).toBe(defaultCam.inertialRadiusOffset);
        expect(fastCam.angularSensibility).toBe(500);

        detachDefault();
        detachFast();
    });

    it("removes its listeners and frame hook on cleanup, and restores angularSensibility", () => {
        const cam = makeCamera();
        const canvas = new FakeCanvas();
        const { scene, hooks } = makeScene();
        const before = cam.angularSensibility;

        const detach = attachFastOrbit(cam, canvas as unknown as HTMLCanvasElement, scene);
        expect(canvas.count()).toBeGreaterThan(0);
        // Library inertia hook + our glide trim hook.
        expect(hooks()).toBe(2);

        detach();
        expect(canvas.count()).toBe(0);
        expect(hooks()).toBe(0);
        expect(cam.angularSensibility).toBe(before);

        // Second call is a no-op.
        expect(() => detach()).not.toThrow();
        expect(canvas.count()).toBe(0);
        expect(hooks()).toBe(0);
        expect(cam.angularSensibility).toBe(before);
    });

    it("does not overwrite a sensibility the caller changed while attached", () => {
        const cam = makeCamera();
        const canvas = new FakeCanvas();
        const { scene } = makeScene();
        const detach = attachFastOrbit(cam, canvas as unknown as HTMLCanvasElement, scene);
        cam.angularSensibility = 777;
        detach();
        expect(cam.angularSensibility).toBe(777);
    });
});
