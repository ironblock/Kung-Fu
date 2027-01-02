import { describe, expect, it } from "vitest";
import { createGeospatialCamera } from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";
import { flyToPlace, type Place } from "./fly-to-place";

const R = 6371000;

function makeScene() {
    const scene = { _beforeRender: [] as Array<(deltaMs: number) => void> };
    return { scene, ctx: scene as unknown as SceneContext };
}

function tick(scene: { _beforeRender: Array<(deltaMs: number) => void> }, deltaMs: number, frames: number) {
    for (let i = 0; i < frames; i++) {
        for (const fn of scene._beforeRender.slice()) fn(deltaMs);
    }
}

const placeA: Place = { yaw: 1.0, pitch: 0.5, radius: 3e6, center: { x: 0, y: 0.8 * R, z: 0.6 * R } };
const placeB: Place = { yaw: -0.7, pitch: 0.3, radius: 2e6, center: { x: R, y: 0, z: 0 } };

describe("flyToPlace", () => {
    it("resolves true when the flight reaches the place", async () => {
        const camera: GeospatialCamera = createGeospatialCamera({ planetRadius: R });
        const { scene, ctx } = makeScene();
        const result = flyToPlace(camera, ctx, placeA, 1000);
        tick(scene, 100, 10);
        expect(await result).toBe(true);
        expect(camera.radius).toBeCloseTo(placeA.radius, 0);
    });

    it("resolves false when another fly-to starts before this one finishes", async () => {
        const camera = createGeospatialCamera({ planetRadius: R });
        const { scene, ctx } = makeScene();
        const first = flyToPlace(camera, ctx, placeA, 1000);
        tick(scene, 100, 3);
        const second = flyToPlace(camera, ctx, placeB, 1000);
        tick(scene, 100, 10);
        expect(await first).toBe(false);
        expect(await second).toBe(true);
    });

    it("resolves false when the library's own fly-to interrupts it", async () => {
        const camera = createGeospatialCamera({ planetRadius: R });
        const { scene, ctx } = makeScene();
        const first = flyToPlace(camera, ctx, placeA, 1000);
        tick(scene, 100, 3);
        // Another caller using the library directly (not through flyToPlace).
        const { flyGeospatialCameraToAsync } = await import("@babylonjs/lite");
        const other = flyGeospatialCameraToAsync(camera, ctx, { radius: 2.5e6, durationMs: 500 });
        expect(await first).toBe(false);
        tick(scene, 100, 10);
        await other;
    });

    it("resolves false when user input cancels the flight", async () => {
        const camera = createGeospatialCamera({ planetRadius: R }) as GeospatialCamera & { _cancelFly?: () => void };
        const { scene, ctx } = makeScene();
        const result = flyToPlace(camera, ctx, placeA, 1000);
        tick(scene, 100, 3);
        camera._cancelFly?.();
        expect(await result).toBe(false);
    });

    it("still resolves true when a new fly-to starts in the same frame the previous one arrived", async () => {
        const camera = createGeospatialCamera({ planetRadius: R });
        const { scene, ctx } = makeScene();
        const first = flyToPlace(camera, ctx, placeA, 1000);
        const firstDriver = scene._beforeRender[0];
        // Finish the first flight, then start another before any microtask runs.
        firstDriver(1000);
        const second = flyToPlace(camera, ctx, placeB, 1000);
        expect(await first).toBe(true);
        tick(scene, 100, 10);
        expect(await second).toBe(true);
    });
});
