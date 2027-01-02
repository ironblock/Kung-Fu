import { describe, expect, it } from "vitest";
import { createArcRotateCamera } from "@babylonjs/lite";
import type { SceneContext } from "@babylonjs/lite";
import { spinAround } from "./turntable";

type Callback = (deltaMs: number) => void;

/** Minimal stand-in for a scene: only the render-loop callback list is used. */
function makeScene() {
    const callbacks: Callback[] = [];
    const scene = { _beforeRender: callbacks } as unknown as SceneContext;
    // Run one frame. Iterates like the library does (live for...of over the list).
    const frame = (deltaMs: number) => {
        for (const cb of callbacks) cb(deltaMs);
    };
    return { scene, frame, callbacks };
}

/**
 * Run frames until the driver detaches itself from the render loop, recording alpha
 * after every frame. The driver removes its callback when it finishes, so an empty
 * callback list means the sweep has completed.
 */
function runUntilDone(
    camera: ReturnType<typeof createArcRotateCamera>,
    scene: ReturnType<typeof makeScene>,
) {
    const alphas = [camera.alpha];
    for (let i = 0; i < 100000 && scene.callbacks.length > 0; i++) {
        scene.frame(1000 / 60);
        alphas.push(camera.alpha);
    }
    return { alphas, done: scene.callbacks.length === 0 };
}

describe("spinAround", () => {
    for (const turns of [0.75, 1, 2]) {
        it(`sweeps exactly ${turns} turn(s) forward without jumping`, async () => {
            const target = { x: 1, y: 2, z: 3 };
            const camera = createArcRotateCamera(0.3, 1.1, 7, target);
            const start = camera.alpha;
            const beta = camera.beta;
            const radius = camera.radius;
            const scene = makeScene();

            const promise = spinAround(camera, scene.scene, turns);
            const { alphas, done } = runUntilDone(camera, scene);
            await promise;

            expect(done).toBe(true);
            expect(camera.alpha).toBe(start + 2 * Math.PI * turns);

            // Moves only forward, never backward.
            const steps = alphas.slice(1).map((a, i) => a - alphas[i]);
            for (const step of steps) expect(step).toBeGreaterThanOrEqual(0);
            // Exponential ease-out: each frame's step is no larger than the one before
            // it (no mid-sweep kicks), so the motion decays smoothly.
            for (let i = 1; i < steps.length; i++) {
                expect(steps[i]).toBeLessThanOrEqual(steps[i - 1] + 1e-12);
            }
            // Arrival is not a snap: the last frame moves a negligible amount.
            expect(steps[steps.length - 1]).toBeLessThan(1e-5);

            // Distance, height and look-at point are untouched.
            expect(camera.beta).toBe(beta);
            expect(camera.radius).toBe(radius);
            expect(camera.target).toEqual({ x: 1, y: 2, z: 3 });
        });
    }

    it("works when the starting alpha is near the ±π wrap", async () => {
        const camera = createArcRotateCamera(Math.PI - 0.05, 1, 5, { x: 0, y: 0, z: 0 });
        const start = camera.alpha;
        const scene = makeScene();
        const promise = spinAround(camera, scene.scene, 0.75);
        const { done } = runUntilDone(camera, scene);
        await promise;
        expect(done).toBe(true);
        expect(camera.alpha).toBe(start + 2 * Math.PI * 0.75);
    });

    it("rejects a negative turn count", async () => {
        const camera = createArcRotateCamera(0, 1, 5, { x: 0, y: 0, z: 0 });
        const scene = makeScene();
        await expect(spinAround(camera, scene.scene, -1)).rejects.toThrow(RangeError);
    });

    it("rejects a sweep that would exceed an alpha limit", async () => {
        const camera = createArcRotateCamera(0, 1, 5, { x: 0, y: 0, z: 0 });
        camera.upperAlphaLimit = Math.PI;
        const scene = makeScene();
        await expect(spinAround(camera, scene.scene, 1)).rejects.toThrow(RangeError);
        expect(scene.callbacks.length).toBe(0);
    });
});
