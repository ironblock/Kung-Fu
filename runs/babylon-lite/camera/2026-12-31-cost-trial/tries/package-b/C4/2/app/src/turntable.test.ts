import { describe, expect, it } from "vitest";
import { createArcRotateCamera } from "@babylonjs/lite";
import type { SceneContext } from "@babylonjs/lite";
import { spinAround } from "./turntable";

type Callback = (deltaMs: number) => void;

// Minimal stand-in for a scene: runFrameInterpolation only touches `_beforeRender`.
function makeScene() {
    const beforeRender: Callback[] = [];
    const scene = { _beforeRender: beforeRender } as unknown as SceneContext;
    const frame = (deltaMs = 1000 / 60) => {
        for (const cb of [...beforeRender]) cb(deltaMs);
    };
    return { scene, beforeRender, frame };
}

function makeCamera() {
    const camera = createArcRotateCamera(0.3, 1.1, 7, { x: 1, y: 2, z: 3 });
    return camera;
}

describe("spinAround", () => {
    for (const turns of [0.75, 1, 2]) {
        it(`glides ${turns} turn(s) forward, monotonically and without jumps`, async () => {
            const camera = makeCamera();
            const { scene, beforeRender, frame } = makeScene();
            const startAlpha = camera.alpha;
            const beta = camera.beta;
            const radius = camera.radius;
            const target = { ...camera.target };
            const goal = startAlpha + 2 * Math.PI * turns;

            let done = false;
            const promise = spinAround(camera, scene, turns).then(() => {
                done = true;
            });

            let prev = camera.alpha;
            let maxStep = 0;
            let frames = 0;
            while (!done && frames < 10000) {
                frame();
                await Promise.resolve();
                await Promise.resolve();
                const step = camera.alpha - prev;
                expect(step).toBeGreaterThanOrEqual(0);
                maxStep = Math.max(maxStep, step);
                expect(camera.alpha).toBeLessThanOrEqual(goal);
                prev = camera.alpha;
                frames++;
            }
            await promise;

            expect(done).toBe(true);
            expect(camera.alpha).toBe(goal);
            expect(camera.beta).toBe(beta);
            expect(camera.radius).toBe(radius);
            expect(camera.target).toEqual(target);
            expect(beforeRender.length).toBe(0);
            expect(maxStep).toBeGreaterThan(0);
        });
    }

    it("resolves immediately for zero turns without moving the camera", async () => {
        const camera = makeCamera();
        const { scene, beforeRender, frame } = makeScene();
        const start = camera.alpha;
        const promise = spinAround(camera, scene, 0);
        frame();
        await promise;
        expect(camera.alpha).toBe(start);
        expect(beforeRender.length).toBe(0);
    });

    it("rejects negative or non-finite turn counts", async () => {
        const camera = makeCamera();
        const { scene } = makeScene();
        await expect(spinAround(camera, scene, -1)).rejects.toThrow(RangeError);
        await expect(spinAround(camera, scene, Number.NaN)).rejects.toThrow(RangeError);
        await expect(spinAround(camera, scene, Infinity)).rejects.toThrow(RangeError);
    });
});
