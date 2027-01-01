import { describe, expect, it } from "vitest";
import { createGeospatialCamera, flyGeospatialCameraToAsync, type SceneContext } from "@babylonjs/lite";
import { flyToPlace, type Place } from "./fly-to-place";

const R = 6_371_000;

function makeScene() {
    const beforeRender: Array<(deltaMs: number) => void> = [];
    const scene = { _beforeRender: beforeRender } as unknown as SceneContext;
    const tick = (frames: number, ms = 16) => {
        for (let i = 0; i < frames; i++) for (const f of [...beforeRender]) f(ms);
    };
    return { scene, tick, beforeRender };
}

const placeA: Place = { yaw: 1.0, pitch: 0.5, radius: 3e6, center: { x: 0, y: R, z: 0 } };
const placeB: Place = { yaw: -2.0, pitch: 0.8, radius: 5e6, center: { x: 0, y: 0, z: R } };

describe("flyToPlace", () => {
    it("resolves true and reaches the place when the flight completes", async () => {
        const camera = createGeospatialCamera({ planetRadius: R });
        const { scene, tick, beforeRender } = makeScene();

        const done = flyToPlace(camera, scene, placeA, 500);
        tick(100);

        await expect(done).resolves.toBe(true);
        expect(camera.yaw).toBeCloseTo(placeA.yaw, 9);
        expect(camera.pitch).toBeCloseTo(placeA.pitch, 9);
        expect(camera.radius).toBeCloseTo(placeA.radius, 3);
        expect(camera.center.y).toBeCloseTo(R, 0);
        expect(beforeRender.length).toBe(0);
    });

    it("resolves true for a place centred on the pole, which the camera clamps", async () => {
        const camera = createGeospatialCamera({ planetRadius: R });
        const { scene, tick } = makeScene();

        const done = flyToPlace(camera, scene, { yaw: 0.3, pitch: 0.6, radius: 4e6, center: { x: 0, y: 0, z: R } }, 300);
        tick(100);

        await expect(done).resolves.toBe(true);
    });

    it("resolves false when another flyGeospatialCameraToAsync call interrupts it", async () => {
        const camera = createGeospatialCamera({ planetRadius: R });
        const { scene, tick } = makeScene();

        const first = flyToPlace(camera, scene, placeA, 1000);
        tick(10);
        // Some other code in the app starts a fly-to.
        const other = flyGeospatialCameraToAsync(camera, scene, { yaw: -2.0, durationMs: 200 });
        await expect(first).resolves.toBe(false);

        tick(50);
        await other;
    });

    it("resolves false when a second flyToPlace interrupts it, and true for the second", async () => {
        const camera = createGeospatialCamera({ planetRadius: R });
        const { scene, tick } = makeScene();

        const first = flyToPlace(camera, scene, placeA, 1000);
        tick(10);
        const second = flyToPlace(camera, scene, placeB, 300);
        await expect(first).resolves.toBe(false);

        tick(100);
        await expect(second).resolves.toBe(true);
        expect(camera.yaw).toBeCloseTo(placeB.yaw, 9);
    });

    it("resolves false and does not reject when the flight cannot start", async () => {
        const camera = createGeospatialCamera({ planetRadius: R });
        const scene = {} as unknown as SceneContext; // no render loop, so the flight cannot start
        await expect(flyToPlace(camera, scene, placeA, 500)).resolves.toBe(false);
    });

    it("still settles with a non-finite duration", async () => {
        const camera = createGeospatialCamera({ planetRadius: R });
        const { scene, tick } = makeScene();

        const done = flyToPlace(camera, scene, placeA, Number.NaN);
        tick(100);
        await expect(done).resolves.toBe(true);
    });
});
