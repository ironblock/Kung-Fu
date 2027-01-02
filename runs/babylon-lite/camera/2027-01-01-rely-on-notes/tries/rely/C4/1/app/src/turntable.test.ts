import { describe, expect, it } from "vitest";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { spinAround } from "./turntable";

type Driver = (deltaMs: number) => boolean | void;

/** Minimal stand-ins: the transition only reads and writes these fields. */
function makeRig(alpha: number, beta: number, radius: number) {
    const camera = {
        alpha,
        beta,
        radius,
        target: { x: 1, y: 2, z: 3 },
        inertialAlphaOffset: 0,
        inertialBetaOffset: 0,
        inertialRadiusOffset: 0,
        inertialPanningX: 0,
        inertialPanningY: 0,
    } as unknown as ArcRotateCamera;
    const scene = { _beforeRender: [] as Driver[] } as unknown as SceneContext;
    return { camera, scene };
}

/** Run one render frame: every registered driver, then let promise continuations run. */
async function frame(scene: SceneContext) {
    const list = (scene as unknown as { _beforeRender: Driver[] })._beforeRender;
    for (const driver of [...list]) driver(1000 / 60);
    // Let continuations run (a finished transition starts the next one in a microtask).
    for (let i = 0; i < 10; i++) await Promise.resolve();
}

async function spinAndRecord(turns: number, startAlpha = 0.3) {
    const { camera, scene } = makeRig(startAlpha, 1.1, 7);
    const alphas: number[] = [camera.alpha];
    const betas: number[] = [];
    const radii: number[] = [];
    const targets: string[] = [];
    let done = false;
    const promise = spinAround(camera, scene, turns).then(() => {
        done = true;
    });
    for (let i = 0; i < 20000 && !done; i++) {
        await frame(scene);
        alphas.push(camera.alpha);
        betas.push(camera.beta);
        radii.push(camera.radius);
        targets.push(`${camera.target.x},${camera.target.y},${camera.target.z}`);
    }
    await promise;
    return { camera, alphas, betas, radii, targets, startAlpha, done };
}

describe("spinAround", () => {
    for (const turns of [0.75, 1, 2]) {
        it(`spins ${turns} turn(s) upward and ends exactly at start + 2π·turns`, async () => {
            const r = await spinAndRecord(turns);
            expect(r.done).toBe(true);
            expect(r.camera.alpha).toBe(r.startAlpha + 2 * Math.PI * turns);

            // Alpha never goes backwards.
            for (let i = 1; i < r.alphas.length; i++) {
                expect(r.alphas[i]).toBeGreaterThanOrEqual(r.alphas[i - 1]);
            }
            // No frame jumps more than a small fraction of a radian.
            for (let i = 1; i < r.alphas.length; i++) {
                expect(r.alphas[i] - r.alphas[i - 1]).toBeLessThan(0.25);
            }
        });
    }

    it("keeps radius, beta and target unchanged throughout", async () => {
        const r = await spinAndRecord(1);
        expect(new Set(r.betas)).toEqual(new Set([1.1]));
        expect(new Set(r.radii)).toEqual(new Set([7]));
        expect(new Set(r.targets)).toEqual(new Set(["1,2,3"]));
    });

    it("rejects non-positive or non-finite turns", async () => {
        const { camera, scene } = makeRig(0, 1, 5);
        await expect(spinAround(camera, scene, 0)).rejects.toThrow(RangeError);
        await expect(spinAround(camera, scene, -1)).rejects.toThrow(RangeError);
        await expect(spinAround(camera, scene, NaN)).rejects.toThrow(RangeError);
    });
});
