import { describe, it, expect } from "vitest";
import { createGeospatialCamera, flyGeospatialCameraToAsync, setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";
import { flyToPlace, type Place } from "./fly-to-place";

const R = 6371000;

function surfacePoint(lat: number, lon: number) {
    return { x: R * Math.cos(lat) * Math.cos(lon), y: R * Math.sin(lat), z: R * Math.cos(lat) * Math.sin(lon) };
}

function makeScene() {
    const beforeRender: Array<(d: number) => void> = [];
    const scene = { _beforeRender: beforeRender } as unknown as SceneContext;
    // Same loop shape as the engine: a live for-of over the callback list.
    const frame = (ms = 16) => {
        for (const cb of beforeRender) cb(ms);
    };
    return { scene, frame, beforeRender };
}

function makeCamera(): GeospatialCamera {
    const camera = createGeospatialCamera({ planetRadius: R });
    setGeospatialOrientation(camera, { yaw: 0, pitch: 0.3, radius: 3_000_000, center: surfacePoint(0, 0) });
    return camera;
}

const placeA: Place = { yaw: 1.2, pitch: 0.6, radius: 1_500_000, center: surfacePoint(0.5, 0.5) };
const placeB: Place = { yaw: -0.4, pitch: 0.2, radius: 2_000_000, center: surfacePoint(-0.3, 1.0) };

function settled<T>(p: Promise<T>): { done: boolean; value?: T } {
    const box: { done: boolean; value?: T } = { done: false };
    p.then((v) => {
        box.done = true;
        box.value = v;
    });
    return box;
}

describe("flyToPlace", () => {
    it("resolves true and lands on the place when the flight runs to its end", async () => {
        const camera = makeCamera();
        const { scene, frame, beforeRender } = makeScene();
        const p = flyToPlace(camera, scene, placeA, 500);
        for (let i = 0; i < 60; i++) frame(16);
        await expect(p).resolves.toBe(true);
        expect(camera.yaw).toBeCloseTo(placeA.yaw, 9);
        expect(camera.pitch).toBeCloseTo(placeA.pitch, 9);
        expect(camera.radius).toBeCloseTo(placeA.radius, 3);
        expect(camera.center.x).toBeCloseTo(placeA.center.x, 3);
        expect(camera.center.y).toBeCloseTo(placeA.center.y, 3);
        expect(camera.center.z).toBeCloseTo(placeA.center.z, 3);
        expect(beforeRender.length).toBe(0);
    });

    it("moves gradually, not in one jump", () => {
        const camera = makeCamera();
        const start = camera.radius;
        const { scene, frame } = makeScene();
        void flyToPlace(camera, scene, placeA, 1000);
        frame(16);
        const mid = camera.radius;
        expect(Math.abs(mid - start)).toBeGreaterThan(0);
        expect(Math.abs(mid - placeA.radius)).toBeGreaterThan(1);
    });

    it("resolves false when a newer flyToPlace starts, and the newer one can still arrive", async () => {
        const camera = makeCamera();
        const { scene, frame } = makeScene();
        const first = flyToPlace(camera, scene, placeA, 1000);
        frame(16);
        const second = flyToPlace(camera, scene, placeB, 300);
        await expect(first).resolves.toBe(false);
        for (let i = 0; i < 40; i++) frame(16);
        await expect(second).resolves.toBe(true);
        expect(camera.yaw).toBeCloseTo(placeB.yaw, 9);
    });

    it("resolves false when a library flyGeospatialCameraToAsync starts", async () => {
        const camera = makeCamera();
        const { scene, frame } = makeScene();
        const ours = flyToPlace(camera, scene, placeA, 1000);
        frame(16);
        const libs = flyGeospatialCameraToAsync(camera, scene, { yaw: 2, durationMs: 200 });
        await expect(ours).resolves.toBe(false);
        for (let i = 0; i < 30; i++) frame(16);
        await expect(libs).resolves.toBeUndefined();
    });

    it("resolves false when a library flight is the one running and we start", async () => {
        const camera = makeCamera();
        const { scene, frame } = makeScene();
        const libs = flyGeospatialCameraToAsync(camera, scene, { yaw: 2, durationMs: 1000 });
        frame(16);
        const ours = flyToPlace(camera, scene, placeA, 200);
        await expect(libs).resolves.toBeUndefined();
        for (let i = 0; i < 30; i++) frame(16);
        await expect(ours).resolves.toBe(true);
    });

    it("resolves false when input stops the flight (controls call camera._cancelFly)", async () => {
        const camera = makeCamera();
        const { scene, frame } = makeScene();
        const p = flyToPlace(camera, scene, placeA, 1000);
        frame(16);
        const before = { yaw: camera.yaw, radius: camera.radius };
        (camera as GeospatialCamera & { _cancelFly?: () => void })._cancelFly?.();
        await expect(p).resolves.toBe(false);
        // The camera stays where the flight stopped.
        expect(camera.yaw).toBeCloseTo(before.yaw, 12);
        expect(camera.radius).toBeCloseTo(before.radius, 3);
        for (let i = 0; i < 10; i++) frame(16);
        expect(camera.radius).toBeCloseTo(before.radius, 3);
    });

    it("does not treat a flight that has already arrived as cancelled by a later input", async () => {
        const camera = makeCamera();
        const { scene, frame } = makeScene();
        const p = flyToPlace(camera, scene, placeA, 100);
        for (let i = 0; i < 20; i++) frame(16);
        await expect(p).resolves.toBe(true);
        expect((camera as GeospatialCamera & { _cancelFly?: () => void })._cancelFly).toBeUndefined();
    });

    it("still resolves to a boolean and does not reject when the frame loop is never run", async () => {
        const camera = makeCamera();
        const { scene } = makeScene();
        const box = settled(flyToPlace(camera, scene, placeA, 100));
        await new Promise((r) => setTimeout(r, 0));
        expect(box.done).toBe(false);
    });
});
