import { describe, expect, it } from "vitest";
import { createGeospatialCamera, flyGeospatialCameraToAsync, getEffectivePitchMax } from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";
import { flyToPlace, type Place } from "./fly-to-place.ts";

const PLANET_RADIUS = 6_371_000;

/** Minimal stand-in for a scene: the render loop walks `_beforeRender` the same way scene-core does. */
function makeScene() {
    const beforeRender: Array<(deltaMs: number) => void> = [];
    const scene = { _beforeRender: beforeRender } as unknown as SceneContext;
    const tick = (deltaMs: number) => {
        for (const cb of beforeRender) cb(deltaMs);
    };
    return { scene, tick, beforeRender };
}

/** Run `frames` render frames of `frameMs` each, then let pending promise continuations run. */
async function runFrames(tick: (ms: number) => void, frames: number, frameMs = 16) {
    for (let i = 0; i < frames; i++) tick(frameMs);
    await Promise.resolve();
}

function pointOnGlobe(latDeg: number, lonDeg: number, radius = PLANET_RADIUS) {
    const lat = (latDeg * Math.PI) / 180;
    const lon = (lonDeg * Math.PI) / 180;
    return {
        x: radius * Math.cos(lat) * Math.cos(lon),
        y: radius * Math.cos(lat) * Math.sin(lon),
        z: radius * Math.sin(lat),
    };
}

function startCamera(): GeospatialCamera {
    const camera = createGeospatialCamera({ planetRadius: PLANET_RADIUS });
    return camera;
}

const paris: Place = { yaw: 0.3, pitch: 0.9, radius: 300_000, center: pointOnGlobe(48.85, 2.35) };
const tokyo: Place = { yaw: -2.1, pitch: 0.5, radius: 120_000, center: pointOnGlobe(35.68, 139.69) };

describe("flyToPlace", () => {
    it("resolves true once the camera has arrived at the place", async () => {
        const camera = startCamera();
        const { scene, tick } = makeScene();
        const result = flyToPlace(camera, scene, paris, 1000);
        await runFrames(tick, 100);
        await expect(result).resolves.toBe(true);
        expect(camera.radius).toBeCloseTo(paris.radius, 3);
        expect(camera.center.x).toBeCloseTo(paris.center.x, 0);
    });

    it("resolves true when the place is where the camera already is", async () => {
        const camera = startCamera();
        const { scene, tick } = makeScene();
        const first = flyToPlace(camera, scene, paris, 200);
        await runFrames(tick, 30);
        await expect(first).resolves.toBe(true);
        // Now the camera is at the place; a fly-to to that same place has nothing to travel.
        const again = flyToPlace(camera, scene, paris, 200);
        await runFrames(tick, 30);
        await expect(again).resolves.toBe(true);
    });

    it("resolves false when another flyToPlace starts before arrival", async () => {
        const camera = startCamera();
        const { scene, tick } = makeScene();
        const first = flyToPlace(camera, scene, paris, 1000);
        await runFrames(tick, 10);
        const second = flyToPlace(camera, scene, tokyo, 500);
        await runFrames(tick, 60);
        await expect(first).resolves.toBe(false);
        await expect(second).resolves.toBe(true);
    });

    it("resolves false when a plain library fly-to interrupts it", async () => {
        const camera = startCamera();
        const { scene, tick } = makeScene();
        const first = flyToPlace(camera, scene, paris, 1000);
        await runFrames(tick, 10);
        const other = flyGeospatialCameraToAsync(camera, scene, { yaw: 1, pitch: 0.2, radius: 50_000, durationMs: 200 });
        await runFrames(tick, 60);
        await expect(first).resolves.toBe(false);
        await other;
    });

    it("resolves false when user input cancels the flight", async () => {
        const camera = startCamera();
        const { scene, tick, beforeRender } = makeScene();
        const first = flyToPlace(camera, scene, paris, 1000);
        await runFrames(tick, 10);
        // attachGeospatialControls cancels through the same hook on user input.
        (camera as unknown as { _cancelFly?: () => void })._cancelFly?.();
        await expect(first).resolves.toBe(false);
        expect(beforeRender.length).toBe(0);
    });

    it("resolves false when cancelled on the frame before completion", async () => {
        const camera = startCamera();
        const { scene, tick } = makeScene();
        const first = flyToPlace(camera, scene, paris, 1000);
        await runFrames(tick, 61); // 976 ms of 1000 ms
        (camera as unknown as { _cancelFly?: () => void })._cancelFly?.();
        await expect(first).resolves.toBe(false);
    });

    it("never rejects, even when the flight cannot start", async () => {
        const camera = startCamera();
        const broken = {
            get _beforeRender(): never {
                throw new Error("no render loop");
            },
        } as unknown as SceneContext;
        await expect(flyToPlace(camera, broken, paris, 100)).resolves.toBe(false);
    });

    it("resolves with a non-finite duration instead of hanging", async () => {
        const camera = startCamera();
        const { scene, tick } = makeScene();
        const result = flyToPlace(camera, scene, paris, Number.NaN);
        await runFrames(tick, 3);
        await expect(result).resolves.toBe(true);
    });

    it("arrives at randomly generated in-limit places (and reports the slack)", async () => {
        let seed = 12345;
        const rand = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
        let worst = 0;
        for (let trial = 0; trial < 200; trial++) {
            const camera = startCamera();
            const { scene, tick } = makeScene();
            const limits = camera.limits;
            const radius = limits.radiusMin + rand() * (limits.radiusMax - limits.radiusMin);
            const pitch = limits.pitchMin + rand() * (getEffectivePitchMax(limits, radius) - limits.pitchMin);
            const yaw = (rand() * 2 - 1) * Math.PI * 3; // beyond [-π, π) on purpose
            const center = pointOnGlobe(rand() * 170 - 85, rand() * 360 - 180);
            // Start somewhere else so the flight has real work to do.
            camera.center = pointOnGlobe(rand() * 170 - 85, rand() * 360 - 180);
            camera.yaw = rand() * 2 - 1;
            camera.pitch = 0.5;
            camera.radius = 5e5;
            const place: Place = { yaw, pitch, radius, center };
            const result = flyToPlace(camera, scene, place, 50 + rand() * 500);
            await runFrames(tick, 200);
            expect(await result).toBe(true);
            worst = Math.max(
                worst,
                Math.abs(camera.radius - radius) / PLANET_RADIUS,
                Math.hypot(camera.center.x - center.x, camera.center.y - center.y, camera.center.z - center.z) / PLANET_RADIUS,
            );
        }
        // Real arrival error should be far below the 1e-9 tolerance.
        expect(worst).toBeLessThan(1e-11);
    });
});
