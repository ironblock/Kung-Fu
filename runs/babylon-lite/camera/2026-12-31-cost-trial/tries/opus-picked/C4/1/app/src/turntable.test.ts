import { describe, expect, it } from "vitest";
import { createArcRotateCamera, setCameraLimits } from "@babylonjs/lite";
import type { SceneContext } from "@babylonjs/lite";
import { spinAround } from "./turntable";

type FakeScene = { _beforeRender: Array<(deltaMs: number) => void> };

function makeScene(): FakeScene {
    return { _beforeRender: [] };
}

function frame(scene: FakeScene, deltaMs = 1000 / 60): void {
    for (const cb of [...scene._beforeRender]) cb(deltaMs);
}

async function runTour(turns: number, start = 0.3, deltaMs = 1000 / 60) {
    const camera = createArcRotateCamera(start, 1.1, 7, { x: 1, y: 2, z: 3 });
    camera.inertialAlphaOffset = 0.05;
    const scene = makeScene();
    let done = false;
    const p = spinAround(camera, scene as unknown as SceneContext, turns).then(() => {
        done = true;
    });
    const alphas = [camera.alpha];
    for (let i = 0; i < 10000 && !done; i++) {
        frame(scene, deltaMs);
        alphas.push(camera.alpha);
        await Promise.resolve();
    }
    await p;
    return { camera, scene, alphas, start };
}

describe("spinAround", () => {
    for (const turns of [0.75, 1, 2]) {
        it(`glides ${turns} turn(s) forward and lands exactly`, async () => {
            const { camera, scene, alphas, start } = await runTour(turns);
            const goal = start + 2 * Math.PI * turns;
            expect(camera.alpha).toBe(goal);
            expect(camera.beta).toBe(1.1);
            expect(camera.radius).toBe(7);
            expect([camera.target.x, camera.target.y, camera.target.z]).toEqual([1, 2, 3]);
            expect(camera.inertialAlphaOffset).toBe(0);
            expect(scene._beforeRender.length).toBe(0);
            // Monotonic, smoothly decelerating, no snap at the end.
            const steps = alphas.slice(1).map((a, i) => a - alphas[i]);
            expect(steps.length).toBeGreaterThan(20);
            for (let i = 0; i < steps.length; i++) {
                expect(steps[i]).toBeGreaterThan(0);
                if (i > 0 && i < steps.length - 1) expect(steps[i]).toBeLessThan(steps[i - 1]);
            }
            expect(steps[steps.length - 1]).toBeLessThan(0.002);
        });
    }

    it("does not move before a frame runs", () => {
        const camera = createArcRotateCamera(0, 1, 5, { x: 0, y: 0, z: 0 });
        void spinAround(camera, makeScene() as unknown as SceneContext, 1);
        expect(camera.alpha).toBe(0);
    });

    it("is frame-rate independent", async () => {
        const a = await runTour(1, 0, 1000 / 30);
        const b = await runTour(1, 0, 1000 / 120);
        expect(a.camera.alpha).toBe(b.camera.alpha);
        // Same position after the same elapsed time (0.5 s).
        expect(a.alphas[15]).toBeCloseTo(b.alphas[60], 9);
    });

    it("rejects when alpha limits block the tour", async () => {
        const camera = createArcRotateCamera(0, 1, 5, { x: 0, y: 0, z: 0 });
        setCameraLimits(camera, { upperAlphaLimit: 3 });
        const scene = makeScene();
        const p = spinAround(camera, scene as unknown as SceneContext, 1);
        frame(scene);
        await expect(p).rejects.toThrow(/alpha limits/);
        expect(camera.alpha).toBe(0);
    });
});
