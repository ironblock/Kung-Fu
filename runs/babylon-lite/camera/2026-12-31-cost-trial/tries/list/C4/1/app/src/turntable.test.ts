import { describe, expect, it } from "vitest";
import { createArcRotateCamera } from "@babylonjs/lite";
import type { SceneContext } from "@babylonjs/lite";
import { spinAround } from "./turntable";

// A stand-in scene: the library's frame runner only needs the _beforeRender list.
// The runner removes itself from the list when it finishes, so an empty list means done.
function makeScene() {
    const list: Array<(deltaMs: number) => void> = [];
    const scene = { _beforeRender: list } as unknown as SceneContext;
    const frame = (deltaMs = 1000 / 60) => {
        for (const cb of [...list]) cb(deltaMs);
    };
    return { scene, list, frame };
}

describe("spinAround", () => {
    for (const turns of [0.75, 1, 2]) {
        it(`sweeps alpha up by 2π·${turns} and resolves at the exact end`, async () => {
            const camera = createArcRotateCamera(0.3, 1.0, 5, { x: 1, y: 2, z: 3 });
            const { scene, list, frame } = makeScene();
            const start = camera.alpha;
            const beta = camera.beta;
            const radius = camera.radius;

            const promise = spinAround(camera, scene, turns);

            let previous = camera.alpha;
            for (let i = 0; i < 100000 && list.length > 0; i++) {
                frame();
                expect(camera.alpha).toBeGreaterThanOrEqual(previous);
                expect(camera.beta).toBe(beta);
                expect(camera.radius).toBe(radius);
                expect(camera.target).toEqual({ x: 1, y: 2, z: 3 });
                previous = camera.alpha;
            }

            expect(list.length).toBe(0);
            await promise;
            expect(camera.alpha).toBe(start + 2 * Math.PI * turns);
        });
    }

    it("rejects a negative turn count", async () => {
        const camera = createArcRotateCamera(0, 1, 5, { x: 0, y: 0, z: 0 });
        const { scene } = makeScene();
        await expect(spinAround(camera, scene, -1)).rejects.toThrow(RangeError);
    });
});
