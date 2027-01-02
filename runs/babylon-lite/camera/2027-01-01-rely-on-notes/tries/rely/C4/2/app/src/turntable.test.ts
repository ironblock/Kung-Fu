import { describe, expect, it } from "vitest";
import { createArcRotateCamera } from "@babylonjs/lite";
import type { SceneContext } from "@babylonjs/lite";
import { spinAround } from "./turntable";

// Minimal stand-in for the render loop: runs the registered before-render hooks
// once per frame, and yields to the microtask queue so chained legs can start.
function fakeScene() {
    const hooks: Array<(dt: number) => void> = [];
    const scene = { _beforeRender: hooks } as unknown as SceneContext;
    const frame = async (dt: number) => {
        for (const h of [...hooks]) h(dt);
        await new Promise((r) => setTimeout(r, 0));
    };
    return { scene, frame };
}

async function runSpin(turns: number, startAlpha = 0.3) {
    const camera = createArcRotateCamera(startAlpha, 1.1, 7, { x: 0, y: 0.5, z: 0 } as any);
    const { scene, frame } = fakeScene();
    const beta0 = camera.beta;
    const radius0 = camera.radius;
    const target0 = { ...camera.target };
    const expected = startAlpha + 2 * Math.PI * turns;

    const alphas: number[] = [startAlpha];
    let done = false;
    const p = spinAround(camera, scene, turns).then(() => {
        done = true;
    });
    for (let i = 0; i < 20000 && !done; i++) {
        await frame(1 / 60);
        alphas.push(camera.alpha);
    }
    await p;
    return { camera, alphas, expected, beta0, radius0, target0 };
}

describe("spinAround", () => {
    it.each([0.75, 1, 2])("spins %s turns forward and ends exactly at start + 2π·turns", async (turns) => {
        const r = await runSpin(turns);
        expect(r.camera.alpha).toBe(r.expected);
        expect(r.camera.beta).toBe(r.beta0);
        expect(r.camera.radius).toBe(r.radius0);
        expect(r.camera.target).toEqual(r.target0);
    });

    it.each([0.75, 1, 2])("%s turns: alpha never decreases and never jumps more than a small step", async (turns) => {
        const r = await runSpin(turns);
        let maxStep = 0;
        for (let i = 1; i < r.alphas.length; i++) {
            const d = r.alphas[i] - r.alphas[i - 1];
            expect(d).toBeGreaterThanOrEqual(-1e-12);
            maxStep = Math.max(maxStep, d);
        }
        // A frame should never move alpha by anything like a leg (π/2).
        expect(maxStep).toBeLessThan(Math.PI / 4);
    });

    it("resolves immediately for zero turns", async () => {
        const camera = createArcRotateCamera(0.3, 1.1, 7, { x: 0, y: 0, z: 0 } as any);
        const { scene } = fakeScene();
        await spinAround(camera, scene, 0);
        expect(camera.alpha).toBe(0.3);
    });

    it("rejects negative turns", async () => {
        const camera = createArcRotateCamera(0, 1.1, 7, { x: 0, y: 0, z: 0 } as any);
        const { scene } = fakeScene();
        await expect(spinAround(camera, scene, -1)).rejects.toThrow(RangeError);
    });
});
