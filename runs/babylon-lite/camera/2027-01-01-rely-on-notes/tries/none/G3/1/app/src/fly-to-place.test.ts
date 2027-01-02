import { describe, expect, it } from "vitest";
import { createGeospatialCamera } from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";
import { flyToPlace } from "./fly-to-place.ts";
import type { Place } from "./fly-to-place.ts";

const R = 6371000;

/** Minimal stand-in for a scene: the fly-to only touches `_beforeRender`. */
function makeScene(): { scene: SceneContext; frame: (dt?: number, n?: number) => void } {
    const hooks: Array<(dt: number) => void> = [];
    const scene = { _beforeRender: hooks } as unknown as SceneContext;
    const frame = (dt = 16, n = 1) => {
        for (let i = 0; i < n; i++) for (const h of [...hooks]) h(dt);
    };
    return { scene, frame };
}

function ecef(latDeg: number, lonDeg: number, radius = R) {
    const lat = (latDeg * Math.PI) / 180;
    const lon = (lonDeg * Math.PI) / 180;
    return {
        x: radius * Math.cos(lat) * Math.cos(lon),
        y: radius * Math.cos(lat) * Math.sin(lon),
        z: radius * Math.sin(lat),
    };
}

const nyc: Place = { yaw: 0.3, pitch: 0.2, radius: 2e6, center: ecef(40.7, -74) };
const paris: Place = { yaw: -1.2, pitch: 0.4, radius: 3e6, center: ecef(48.85, 2.35) };
const tokyo: Place = { yaw: 2.5, pitch: 0.1, radius: 1.5e6, center: ecef(35.7, 139.7) };

function newCamera(): GeospatialCamera {
    return createGeospatialCamera({ planetRadius: R });
}

describe("flyToPlace", () => {
    it("resolves true and lands on the place when the flight completes", async () => {
        const camera = newCamera();
        const { scene, frame } = makeScene();

        const result = flyToPlace(camera, scene, nyc, 500);
        frame(16, 60);

        expect(await result).toBe(true);
        expect(camera.center.x).toBeCloseTo(nyc.center.x, -1);
        expect(camera.center.y).toBeCloseTo(nyc.center.y, -1);
        expect(camera.center.z).toBeCloseTo(nyc.center.z, -1);
        expect(camera.radius).toBeCloseTo(nyc.radius, 3);
        expect(camera.yaw).toBeCloseTo(nyc.yaw, 9);
        expect(camera.pitch).toBeCloseTo(nyc.pitch, 9);
    });

    it("moves smoothly: the camera is partway along the path mid-flight", async () => {
        const camera = newCamera();
        const { scene, frame } = makeScene();
        const before = camera.radius;

        const result = flyToPlace(camera, scene, nyc, 1000);
        frame(16, 10);
        const mid = camera.radius;
        expect(mid).not.toBeCloseTo(before, 0);
        expect(mid).not.toBeCloseTo(nyc.radius, 0);

        frame(16, 100);
        expect(await result).toBe(true);
    });

    it("resolves false when another fly-to starts before this one arrives", async () => {
        const camera = newCamera();
        const { scene, frame } = makeScene();

        const first = flyToPlace(camera, scene, nyc, 1000);
        frame(16, 5);
        const second = flyToPlace(camera, scene, paris, 500);

        expect(await first).toBe(false);
        frame(16, 100);
        expect(await second).toBe(true);
        expect(camera.center.x).toBeCloseTo(paris.center.x, -1);
    });

    it("resolves false when a fly-to is started by code outside flyToPlace", async () => {
        const { flyGeospatialCameraToAsync } = await import("@babylonjs/lite");
        const camera = newCamera();
        const { scene, frame } = makeScene();

        const first = flyToPlace(camera, scene, nyc, 1000);
        frame(16, 5);
        const other = flyGeospatialCameraToAsync(camera, scene, { radius: 5e6, durationMs: 200 });

        expect(await first).toBe(false);
        frame(16, 100);
        await other;
    });

    it("resolves false when user input cancels the flight", async () => {
        const camera = newCamera();
        const { scene, frame } = makeScene();

        const result = flyToPlace(camera, scene, tokyo, 1000);
        frame(16, 5);
        // Same call the library's controls make when the user pans, rotates or zooms.
        (camera as unknown as { _cancelFly?: () => void })._cancelFly?.();
        frame(16, 100);

        expect(await result).toBe(false);
    });

    it("resolves true for a place the camera is already at", async () => {
        const camera = newCamera();
        const { scene, frame } = makeScene();
        const here: Place = {
            yaw: camera.yaw,
            pitch: camera.pitch,
            radius: camera.radius,
            center: { ...camera.center },
        };

        const result = flyToPlace(camera, scene, here, 200);
        frame(16, 50);

        expect(await result).toBe(true);
    });

    it("settles when durationMs is not finite", async () => {
        const camera = newCamera();
        const { scene, frame } = makeScene();

        const result = flyToPlace(camera, scene, nyc, Number.NaN);
        frame(16, 5);

        expect(await result).toBe(true);
    });

    it("never rejects, even when the flight setup throws", async () => {
        const { scene } = makeScene();
        const broken = {} as GeospatialCamera;

        await expect(flyToPlace(broken, scene, nyc, 100)).resolves.toBe(false);
    });
});
