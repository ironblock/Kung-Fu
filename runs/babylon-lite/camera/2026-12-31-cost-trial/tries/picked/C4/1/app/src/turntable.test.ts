import { describe, expect, it } from "vitest";
import { interpolateArcRotateCamera } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { spinAround } from "./turntable";

const FrameMs = 1000 / 60;

function makeScene() {
    const list: Array<(deltaMs: number) => void> = [];
    const scene = { _beforeRender: list } as unknown as SceneContext;
    // Mirrors the render loop: a live for...of over the callback list.
    const frame = (deltaMs = FrameMs) => {
        for (const cb of list) cb(deltaMs);
    };
    return { scene, list, frame };
}

function makeCamera(alpha: number, beta: number, radius: number, target: { x: number; y: number; z: number }) {
    return {
        alpha,
        beta,
        radius,
        target: { ...target },
        inertialAlphaOffset: 0,
        inertialBetaOffset: 0,
        inertialRadiusOffset: 0,
        inertialPanningX: 0,
        inertialPanningY: 0,
    } as unknown as ArcRotateCamera;
}

function runUntilDone(done: { value: boolean }, frame: () => void, limit = 10000) {
    for (let i = 0; i < limit && !done.value; i++) frame();
    expect(done.value).toBe(true);
}

describe("spinAround", () => {
    for (const turns of [0.75, 1, 2]) {
        it(`ends exactly at start + 2*PI*${turns} and resolves`, () => {
            const { scene, frame, list } = makeScene();
            const start = 0.4;
            const camera = makeCamera(start, 1.1, 5, { x: 0, y: 0, z: 0 });
            const done = { value: false };
            spinAround(camera, scene, turns).then(() => (done.value = true));

            runUntilDone(done, frame);
            expect(camera.alpha).toBe(start + 2 * Math.PI * turns);
            expect(list.length).toBe(0);
        });
    }

    it("keeps beta, radius and target unchanged on every frame", () => {
        const { scene, frame } = makeScene();
        const camera = makeCamera(0, 1.1, 5, { x: 1, y: 2, z: 3 });
        const done = { value: false };
        spinAround(camera, scene, 2).then(() => (done.value = true));

        for (let i = 0; i < 10000 && !done.value; i++) {
            frame();
            expect(camera.beta).toBe(1.1);
            expect(camera.radius).toBe(5);
            expect(camera.target).toEqual({ x: 1, y: 2, z: 3 });
        }
        expect(done.value).toBe(true);
    });

    it("moves only in the direction of growing alpha, with no jump", () => {
        const { scene, frame } = makeScene();
        const camera = makeCamera(0, 1, 5, { x: 0, y: 0, z: 0 });
        const done = { value: false };
        spinAround(camera, scene, 2).then(() => (done.value = true));

        const deltas: number[] = [];
        let prev = camera.alpha;
        for (let i = 0; i < 10000 && !done.value; i++) {
            frame();
            deltas.push(camera.alpha - prev);
            prev = camera.alpha;
        }
        expect(done.value).toBe(true);
        for (const d of deltas) expect(d).toBeGreaterThanOrEqual(0);
        // Damped motion: per-frame steps never grow, except the final settle snap.
        for (let i = 1; i < deltas.length - 1; i++) {
            expect(deltas[i]).toBeLessThanOrEqual(deltas[i - 1] + 1e-12);
        }
        // The final snap is below the library's settle threshold.
        expect(deltas[deltas.length - 1]).toBeLessThan(0.001);
    });

    it("matches the library's interpolateArcRotateCamera for a sub-PI move", () => {
        const start = 0.3;
        const move = 1.0; // less than PI, so the library's shortest-arc path is the same path

        const libScene = makeScene();
        const libCamera = makeCamera(start, 1.1, 5, { x: 0, y: 0, z: 0 });
        const libDone = { value: false };
        interpolateArcRotateCamera(libCamera, libScene.scene, { alpha: start + move }).then(() => (libDone.value = true));

        const ourScene = makeScene();
        const ourCamera = makeCamera(start, 1.1, 5, { x: 0, y: 0, z: 0 });
        const ourDone = { value: false };
        spinAround(ourCamera, ourScene.scene, move / (2 * Math.PI)).then(() => (ourDone.value = true));

        for (let i = 0; i < 10000 && !(libDone.value && ourDone.value); i++) {
            libScene.frame();
            ourScene.frame();
            expect(ourCamera.alpha).toBeCloseTo(libCamera.alpha, 12);
        }
        expect(libDone.value && ourDone.value).toBe(true);
    });

    it("rejects a negative turn count", async () => {
        const { scene } = makeScene();
        const camera = makeCamera(0, 1, 5, { x: 0, y: 0, z: 0 });
        await expect(spinAround(camera, scene, -1)).rejects.toThrow(RangeError);
    });
});
