import { describe, expect, it } from "vitest";
import { createArcRotateCamera } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { spinAround } from "./turntable";

type Callback = (deltaMs: number) => void;

/** Minimal stand-in for a scene: the only thing the spin needs is the render loop list. */
function fakeScene(): { scene: SceneContext; frame: (deltaMs?: number) => void; pending: () => number } {
    const list: Array<Callback | undefined> = [];
    const scene = { _beforeRender: list } as unknown as SceneContext;
    const frame = (deltaMs = 1000 / 60): void => {
        for (const cb of [...list]) cb?.(deltaMs);
        // Mirror the real loop: drop retired entries.
        while (list.length > 0 && list[list.length - 1] === undefined) list.pop();
    };
    const pending = (): number => list.filter(Boolean).length;
    return { scene, frame, pending };
}

function setup(): { camera: ArcRotateCamera; scene: SceneContext; frame: (deltaMs?: number) => void; pending: () => number } {
    const camera = createArcRotateCamera(0.4, 1.1, 7, { x: 1, y: 2, z: 3 });
    return { camera, ...fakeScene() };
}

describe("spinAround", () => {
    for (const turns of [0.75, 1, 2]) {
        it(`spins ${turns} turn(s) forward and lands exactly on start + 2π·turns`, async () => {
            const { camera, scene, frame } = setup();
            const start = camera.alpha;
            const beta = camera.beta;
            const radius = camera.radius;
            const target = { ...camera.target };

            let done = false;
            const p = spinAround(camera, scene, turns).then(() => {
                done = true;
            });

            let prev = camera.alpha;
            let frames = 0;
            while (!done && frames < 100000) {
                frame();
                await Promise.resolve();
                expect(camera.alpha).toBeGreaterThanOrEqual(prev);
                expect(camera.alpha - prev).toBeLessThan(Math.PI);
                expect(camera.beta).toBe(beta);
                expect(camera.radius).toBe(radius);
                expect(camera.target).toEqual(target);
                prev = camera.alpha;
                frames++;
            }

            await p;
            expect(camera.alpha).toBe(start + 2 * Math.PI * turns);
            expect(frames).toBeGreaterThan(1);
        });
    }

    it("removes its render-loop callback once finished", async () => {
        const { camera, scene, frame, pending } = setup();
        const p = spinAround(camera, scene, 1);
        frame();
        expect(pending()).toBe(1);
        let guard = 0;
        while (guard++ < 100000) {
            frame();
            if (pending() === 0) break;
        }
        await p;
        expect(pending()).toBe(0);
    });

    it("rejects when something else moves the camera", async () => {
        const { camera, scene, frame } = setup();
        const p = spinAround(camera, scene, 1);
        frame();
        camera.alpha += 0.5;
        frame();
        await expect(p).rejects.toThrow(/moved by something else/);
    });

    it("rejects negative or non-finite turns", async () => {
        const { camera, scene } = setup();
        await expect(spinAround(camera, scene, -1)).rejects.toBeInstanceOf(RangeError);
        await expect(spinAround(camera, scene, Number.NaN)).rejects.toBeInstanceOf(RangeError);
    });
});
