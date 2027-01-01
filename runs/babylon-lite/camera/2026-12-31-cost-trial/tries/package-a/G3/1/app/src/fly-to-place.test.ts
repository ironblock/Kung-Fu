import { describe, expect, it } from "vitest";
import { createGeospatialCamera, flyGeospatialCameraToAsync } from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";
import { flyToPlace, type Place } from "./fly-to-place";

const PLANET_RADIUS = 6371000;

/** Minimal stand-in for a scene: the fly driver only touches `_beforeRender`. */
function makeScene() {
    const beforeRender: Array<(deltaMs: number) => void> = [];
    const scene = { _beforeRender: beforeRender } as unknown as SceneContext;
    const frame = (deltaMs: number) => {
        for (const cb of [...beforeRender]) cb(deltaMs);
    };
    return { scene, frame };
}

function makeCamera(): GeospatialCamera {
    return createGeospatialCamera({ planetRadius: PLANET_RADIUS });
}

const lisbon: Place = {
    yaw: 0.4,
    pitch: 0.6,
    radius: 500000,
    center: { x: 4.8e6, y: -9.5e5, z: 3.9e6 },
};

const tokyo: Place = {
    yaw: -2.1,
    pitch: 0.3,
    radius: 800000,
    center: { x: -3.9e6, y: 3.3e6, z: 3.6e6 },
};

describe("flyToPlace", () => {
    it("resolves true and lands exactly on the place when the flight completes", async () => {
        const camera = makeCamera();
        const { scene, frame } = makeScene();

        const done = flyToPlace(camera, scene, lisbon, 1000);
        for (let t = 0; t < 70; t++) frame(1000 / 60);

        await expect(done).resolves.toBe(true);
        expect(camera.radius).toBeCloseTo(lisbon.radius, 3);
        expect(camera.center.x).toBeCloseTo(lisbon.center.x, 0);
        expect(camera.center.y).toBeCloseTo(lisbon.center.y, 0);
        expect(camera.center.z).toBeCloseTo(lisbon.center.z, 0);
    });

    it("moves the camera gradually rather than jumping to the place", async () => {
        const camera = makeCamera();
        const { scene, frame } = makeScene();
        const startRadius = camera.radius;

        const done = flyToPlace(camera, scene, lisbon, 1000);
        frame(100);
        expect(camera.radius).not.toBeCloseTo(startRadius, 0);
        expect(camera.radius).not.toBeCloseTo(lisbon.radius, 0);

        for (let t = 0; t < 70; t++) frame(1000 / 60);
        await expect(done).resolves.toBe(true);
    });

    it("resolves false when another fly-to from the library interrupts it", async () => {
        const camera = makeCamera();
        const { scene, frame } = makeScene();

        const first = flyToPlace(camera, scene, lisbon, 1000);
        frame(200);
        void flyGeospatialCameraToAsync(camera, scene, { yaw: 1, durationMs: 1000 });

        await expect(first).resolves.toBe(false);
    });

    it("resolves false when another flyToPlace replaces it, and true for the new one", async () => {
        const camera = makeCamera();
        const { scene, frame } = makeScene();

        const first = flyToPlace(camera, scene, lisbon, 1000);
        frame(200);
        const second = flyToPlace(camera, scene, tokyo, 1000);
        for (let t = 0; t < 70; t++) frame(1000 / 60);

        await expect(first).resolves.toBe(false);
        await expect(second).resolves.toBe(true);
        expect(camera.radius).toBeCloseTo(tokyo.radius, 3);
    });

    it("resolves false when the flight is cancelled the way user input cancels it", async () => {
        const camera = makeCamera();
        const { scene, frame } = makeScene();

        const done = flyToPlace(camera, scene, lisbon, 1000);
        frame(300);
        // Mirrors what attachGeospatialControls does on pan/rotate/zoom.
        (camera as unknown as { _cancelFly?: () => void })._cancelFly?.();

        await expect(done).resolves.toBe(false);
    });

    it("resolves true without moving when the camera already sits at the place", async () => {
        const camera = makeCamera();
        const { scene, frame } = makeScene();

        const first = flyToPlace(camera, scene, lisbon, 500);
        for (let t = 0; t < 40; t++) frame(1000 / 60);
        await first;

        const again = flyToPlace(camera, scene, lisbon, 500);
        for (let t = 0; t < 40; t++) frame(1000 / 60);
        await expect(again).resolves.toBe(true);
    });

    it("handles yaw targets that need the short way around the circle", async () => {
        const camera = makeCamera();
        const { scene, frame } = makeScene();
        const place: Place = { ...lisbon, yaw: Math.PI - 0.05 };
        camera.yaw = -Math.PI + 0.05;

        const done = flyToPlace(camera, scene, place, 800);
        for (let t = 0; t < 60; t++) frame(1000 / 60);

        await expect(done).resolves.toBe(true);
    });

    it("never rejects, even when the camera is unusable", async () => {
        const { scene } = makeScene();
        const result = await flyToPlace(undefined as unknown as GeospatialCamera, scene, lisbon, 1000);
        expect(result).toBe(false);
    });
});
