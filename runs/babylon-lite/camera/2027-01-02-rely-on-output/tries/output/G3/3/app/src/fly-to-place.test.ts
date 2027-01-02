import { describe, it, expect } from "vitest";
import { createGeospatialCamera, flyGeospatialCameraToAsync } from "@babylonjs/lite";
import type { SceneContext } from "@babylonjs/lite";
import { flyToPlace, type Place } from "./fly-to-place";

const R = 6371000;

function makeScene() {
    const before: Array<(dt: number) => void> = [];
    const scene = { _beforeRender: before } as unknown as SceneContext;
    const step = (frames: number) => {
        for (let i = 0; i < frames; i++) {
            for (const fn of [...before]) fn(1000 / 60);
        }
    };
    return { scene, step };
}

const placeA: Place = { yaw: 0.5, pitch: 0.6, radius: R * 0.5, center: { x: R * 0.6, y: R * 0.3, z: R * 0.7 } };
const placeB: Place = { yaw: -1.2, pitch: 0.2, radius: R * 1.5, center: { x: -R * 0.5, y: R * 0.8, z: R * 0.2 } };

describe("flyToPlace", () => {
    it("resolves true when the flight completes", async () => {
        const camera = createGeospatialCamera({ planetRadius: R });
        const { scene, step } = makeScene();
        const p = flyToPlace(camera, scene, placeA, 200);
        step(30);
        expect(await p).toBe(true);
        expect(camera.yaw).toBeCloseTo(placeA.yaw, 9);
        expect(camera.pitch).toBeCloseTo(placeA.pitch, 9);
        expect(camera.radius).toBeCloseTo(placeA.radius, 3);
        expect(scene._beforeRender.length).toBe(0);
    });

    it("resolves true when the camera is already at the place", async () => {
        const camera = createGeospatialCamera({ planetRadius: R });
        const { scene, step } = makeScene();
        const p = flyToPlace(camera, scene, placeA, 100);
        step(30);
        expect(await p).toBe(true);
        const q = flyToPlace(camera, scene, placeA, 100);
        step(30);
        expect(await q).toBe(true);
    });

    it("resolves false when another fly-to from this function starts", async () => {
        const camera = createGeospatialCamera({ planetRadius: R });
        const { scene, step } = makeScene();
        const first = flyToPlace(camera, scene, placeA, 500);
        step(3);
        const second = flyToPlace(camera, scene, placeB, 200);
        step(60);
        expect(await first).toBe(false);
        expect(await second).toBe(true);
    });

    it("resolves false when the library's fly-to starts elsewhere in the app", async () => {
        const camera = createGeospatialCamera({ planetRadius: R });
        const { scene, step } = makeScene();
        const first = flyToPlace(camera, scene, placeA, 500);
        step(3);
        const other = flyGeospatialCameraToAsync(camera, scene, { yaw: 2, pitch: 0.1, radius: R, durationMs: 100 });
        step(60);
        expect(await first).toBe(false);
        await other;
    });

    it("resolves false when the flight is cancelled by user input", async () => {
        const camera = createGeospatialCamera({ planetRadius: R });
        const { scene, step } = makeScene();
        const p = flyToPlace(camera, scene, placeA, 500);
        step(5);
        (camera as unknown as { _cancelFly?: () => void })._cancelFly?.();
        step(60);
        expect(await p).toBe(false);
    });

    it("resolves false when cancelled before the first frame", async () => {
        const camera = createGeospatialCamera({ planetRadius: R });
        const { scene, step } = makeScene();
        const p = flyToPlace(camera, scene, placeA, 500);
        (camera as unknown as { _cancelFly?: () => void })._cancelFly?.();
        step(60);
        expect(await p).toBe(false);
    });

    it("never rejects", async () => {
        const camera = createGeospatialCamera({ planetRadius: R });
        const bad = { _beforeRender: null } as unknown as SceneContext;
        await expect(flyToPlace(camera, bad, placeA, 100)).resolves.toBe(false);
    });
});
