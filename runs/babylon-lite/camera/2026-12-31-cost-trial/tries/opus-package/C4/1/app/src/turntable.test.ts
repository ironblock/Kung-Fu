import { describe, expect, it } from "vitest";
import { createArcRotateCamera } from "@babylonjs/lite";
import type { SceneContext } from "@babylonjs/lite";
import { spinAround } from "./turntable.ts";

/** Minimal stand-in for a running scene: only the before-render hook list is used. */
function fakeScene() {
    const hooks: Array<(deltaMs: number) => void> = [];
    const scene = { _beforeRender: hooks } as unknown as SceneContext;
    const frame = (ms = 1000 / 60) => {
        for (const cb of [...hooks]) cb(ms);
    };
    return { scene, frame, hooks };
}

async function run(turns: number, startAlpha = 0.3, frameMs = 1000 / 60) {
    const camera = createArcRotateCamera(startAlpha, 1.1, 7, { x: 1, y: 2, z: 3 });
    const { scene, frame } = fakeScene();
    let done = false;
    const p = spinAround(camera, scene, turns).then(() => {
        done = true;
    });
    const alphas = [camera.alpha];
    for (let i = 0; i < 10000 && !done; i++) {
        frame(frameMs);
        alphas.push(camera.alpha);
        await Promise.resolve();
    }
    await p;
    return { camera, alphas };
}

describe("spinAround", () => {
    for (const turns of [0.75, 1, 2]) {
        it(`spins ${turns} turns forward and lands exactly`, async () => {
            const start = 0.3;
            const { camera, alphas } = await run(turns, start);
            expect(camera.alpha).toBe(start + 2 * Math.PI * turns);
            expect(camera.beta).toBe(1.1);
            expect(camera.radius).toBe(7);
            expect({ x: camera.target.x, y: camera.target.y, z: camera.target.z }).toEqual({ x: 1, y: 2, z: 3 });
            for (let i = 1; i < alphas.length; i++) {
                const d = alphas[i] - alphas[i - 1];
                expect(d).toBeGreaterThanOrEqual(0);
                // Each step is smaller than the previous one (eased), except the tiny final settle.
                if (i >= 2 && i < alphas.length - 1) expect(d).toBeLessThanOrEqual(alphas[i - 1] - alphas[i - 2]);
            }
            // The final settle is below the library's termination threshold.
            expect(alphas[alphas.length - 1] - alphas[alphas.length - 2]).toBeLessThan(0.002);
        });
    }

    it("rejects when something else moves the camera", async () => {
        const camera = createArcRotateCamera(0, 1, 5, { x: 0, y: 0, z: 0 });
        const { scene, frame, hooks } = fakeScene();
        const p = spinAround(camera, scene, 1);
        frame();
        camera.beta = 0.5;
        frame();
        await expect(p).rejects.toThrow(/interrupted/);
        expect(hooks.filter((h) => h.name === "driver")).toHaveLength(0);
    });

    it("rejects negative turns", async () => {
        const camera = createArcRotateCamera(0, 1, 5, { x: 0, y: 0, z: 0 });
        await expect(spinAround(camera, fakeScene().scene, -1)).rejects.toThrow(RangeError);
    });
});
