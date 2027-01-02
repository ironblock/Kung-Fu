import { describe, expect, it } from "vitest";
import { createGeospatialCamera } from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";
import { flyToPlace, type Place } from "./fly-to-place";

const PLANET_RADIUS = 6_371_000;

type BeforeRender = (deltaMs: number) => void;

/** Minimal stand-in for the scene: the fly code only uses `_beforeRender`. */
function makeScene() {
    const beforeRender: BeforeRender[] = [];
    const scene = { _beforeRender: beforeRender } as unknown as SceneContext;
    /** Run `frames` render ticks of `deltaMs` each, over a copy so callbacks may remove themselves. */
    const run = (frames: number, deltaMs = 16) => {
        for (let i = 0; i < frames; i++) {
            for (const cb of [...beforeRender]) cb(deltaMs);
        }
    };
    return { scene, run, beforeRender };
}

function makeCamera(): GeospatialCamera {
    return createGeospatialCamera({ planetRadius: PLANET_RADIUS });
}

function placeAt(lon: number, lat: number, yaw: number, pitch: number, radius: number): Place {
    return {
        yaw,
        pitch,
        radius,
        center: {
            x: PLANET_RADIUS * Math.cos(lat) * Math.cos(lon),
            y: PLANET_RADIUS * Math.sin(lat),
            z: PLANET_RADIUS * Math.cos(lat) * Math.sin(lon),
        },
    };
}

describe("flyToPlace", () => {
    it("resolves true and leaves the camera at the place when the flight completes", async () => {
        const camera = makeCamera();
        const { scene, run } = makeScene();
        const place = placeAt(0.2, 0.1, 0.5, 0.6, 1_000_000);

        const done = flyToPlace(camera, scene, place, 500);
        run(100);
        await expect(done).resolves.toBe(true);
        expect(camera.yaw).toBeCloseTo(place.yaw, 9);
        expect(camera.pitch).toBeCloseTo(place.pitch, 9);
        expect(camera.radius).toBeCloseTo(place.radius, 3);
    });

    it("resolves false when another fly-to starts before the first arrives", async () => {
        const camera = makeCamera();
        const { scene, run } = makeScene();
        const first = placeAt(0.2, 0.1, 0.5, 0.6, 1_000_000);
        const second = placeAt(-0.4, -0.3, 1.0, 0.4, 2_000_000);

        const p1 = flyToPlace(camera, scene, first, 1000);
        run(10);
        const p2 = flyToPlace(camera, scene, second, 300);
        run(100);

        await expect(p1).resolves.toBe(false);
        await expect(p2).resolves.toBe(true);
    });

    it("resolves false when a flight is cancelled through the camera (e.g. user input)", async () => {
        const camera = makeCamera();
        const { scene, run, beforeRender } = makeScene();
        const place = placeAt(0.2, 0.1, 0.5, 0.6, 1_000_000);

        const done = flyToPlace(camera, scene, place, 1000);
        run(5);
        (camera as unknown as { _cancelFly?: () => void })._cancelFly?.();
        run(5);

        await expect(done).resolves.toBe(false);
        expect(beforeRender.length).toBe(0);
    });

    it("never rejects, even when the flight throws synchronously", async () => {
        const camera = makeCamera();
        const { scene } = makeScene();
        (camera as unknown as { _cancelFly?: () => void })._cancelFly = () => {
            throw new Error("boom");
        };
        const place = placeAt(0.2, 0.1, 0.5, 0.6, 1_000_000);
        await expect(flyToPlace(camera, scene, place, 500)).resolves.toBe(false);
    });
});
