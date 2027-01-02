import { describe, it, expect } from "vitest";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { spinAround } from "./turntable";

const TWO_PI = Math.PI * 2;
const FRAME_MS = 1000 / 60;

// Minimal stand-ins: interpolateArcRotateCamera only touches these fields.
function makeRig(startAlpha: number, extra: Partial<ArcRotateCamera> = {}) {
    const camera = {
        alpha: startAlpha,
        beta: 1.1,
        radius: 7,
        target: { x: 1, y: 2, z: 3 },
        inertialAlphaOffset: 0,
        inertialBetaOffset: 0,
        inertialRadiusOffset: 0,
        inertialPanningX: 0,
        inertialPanningY: 0,
        ...extra,
    } as unknown as ArcRotateCamera;
    const scene = { _beforeRender: [] as Array<(ms: number) => void> } as unknown as SceneContext;
    return { camera, scene };
}

// Drive the render loop the way a scene does: run the callbacks, then let promise
// continuations (which start the next leg) run before the next frame.
async function runFrames(camera: ArcRotateCamera, scene: SceneContext, isDone: () => boolean) {
    const alphas: number[] = [camera.alpha];
    const list = (scene as unknown as { _beforeRender: Array<(ms: number) => void> })._beforeRender;
    for (let frame = 0; frame < 20000 && !isDone(); frame++) {
        for (const callback of [...list]) callback(FRAME_MS);
        alphas.push(camera.alpha);
        await new Promise((resolve) => setTimeout(resolve, 0));
    }
    return alphas;
}

describe("spinAround", () => {
    it.each([0.75, 1, 2])("turns %s ends at start + 2π·turns, monotonic, no large per-frame step", async (turns) => {
        const startAlpha = 2.9; // near π, so a wrap-around bug would show up here
        const { camera, scene } = makeRig(startAlpha);
        const beta = camera.beta;
        const radius = camera.radius;
        const target = { ...camera.target };

        let done = false;
        const promise = spinAround(camera, scene, turns).then(() => {
            done = true;
        });
        const alphas = await runFrames(camera, scene, () => done);
        await promise;

        expect(done).toBe(true);
        expect(camera.alpha).toBeCloseTo(startAlpha + TWO_PI * turns, 9);

        for (let i = 1; i < alphas.length; i++) {
            const step = alphas[i] - alphas[i - 1];
            expect(step).toBeGreaterThanOrEqual(0);
            expect(step).toBeLessThan(0.25); // no jump between frames
        }

        expect(camera.beta).toBe(beta);
        expect(camera.radius).toBe(radius);
        expect(camera.target).toEqual(target);
    });

    it("does not move the camera before a frame runs", () => {
        const { camera, scene } = makeRig(0.3);
        void spinAround(camera, scene, 1);
        expect(camera.alpha).toBe(0.3);
    });

    it("rejects a negative turn count", async () => {
        const { camera, scene } = makeRig(0.3);
        await expect(spinAround(camera, scene, -1)).rejects.toThrow(RangeError);
        expect(camera.alpha).toBe(0.3);
    });

    it("rejects, without moving, when alpha limits cannot hold the path", async () => {
        const { camera, scene } = makeRig(0.3, { upperAlphaLimit: 2 } as Partial<ArcRotateCamera>);
        await expect(spinAround(camera, scene, 1)).rejects.toThrow(RangeError);
        expect(camera.alpha).toBe(0.3);
    });
});
