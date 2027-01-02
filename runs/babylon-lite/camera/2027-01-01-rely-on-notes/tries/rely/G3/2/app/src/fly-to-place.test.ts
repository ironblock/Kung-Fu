import { describe, expect, it } from "vitest";
import { createGeospatialCamera, flyGeospatialCameraToAsync } from "@babylonjs/lite";
import type { SceneContext } from "@babylonjs/lite";
import { flyToPlace, type Place } from "./fly-to-place";

const R = 6371000;

/** Minimal stand-in for a scene: only the render-loop list that the fly driver uses. */
function makeScene() {
    const beforeRender: Array<(deltaMs: number) => void> = [];
    const scene = { _beforeRender: beforeRender } as unknown as SceneContext;
    /** Run one frame: every callback present at the start of the frame. */
    const frame = () => {
        for (const cb of [...beforeRender]) cb(16);
    };
    return { scene, frame };
}

function placeAt(latDeg: number, lonDeg: number, yaw: number, pitch: number, radius: number): Place {
    const lat = (latDeg * Math.PI) / 180;
    const lon = (lonDeg * Math.PI) / 180;
    return {
        yaw,
        pitch,
        radius,
        center: { x: R * Math.cos(lat) * Math.cos(lon), y: R * Math.cos(lat) * Math.sin(lon), z: R * Math.sin(lat) },
    };
}

/** Settles when the promise does, while driving frames. */
async function settle<T>(promise: Promise<T>, frame: () => void): Promise<T> {
    let done = false;
    promise.then(() => (done = true), () => (done = true));
    for (let i = 0; i < 2000 && !done; i++) {
        frame();
        await Promise.resolve();
    }
    return promise;
}

describe("flyToPlace", () => {
    it("resolves true when the flight completes at the place", async () => {
        const camera = createGeospatialCamera({ planetRadius: R });
        const { scene, frame } = makeScene();
        const place = placeAt(10, 20, 0.5, 0.6, R * 2);

        const result = await settle(flyToPlace(camera, scene, place, 1000), frame);

        expect(result).toBe(true);
        expect(camera.radius).toBeCloseTo(R * 2, 3);
        expect(camera.pitch).toBeCloseTo(0.6, 9);
    });

    it("resolves false when a newer fly-to interrupts it", async () => {
        const camera = createGeospatialCamera({ planetRadius: R });
        const { scene, frame } = makeScene();
        const first = placeAt(10, 20, 0.5, 0.6, R * 2);
        const second = placeAt(-30, 100, 2.0, 0.3, R * 3);

        const firstResult = flyToPlace(camera, scene, first, 1000);
        frame();
        frame();
        const secondResult = flyToPlace(camera, scene, second, 1000);

        expect(await settle(firstResult, frame)).toBe(false);
        expect(await settle(secondResult, frame)).toBe(true);
    });

    it("resolves false when a flight from elsewhere interrupts it", async () => {
        const camera = createGeospatialCamera({ planetRadius: R });
        const { scene, frame } = makeScene();
        const first = placeAt(10, 20, 0.5, 0.6, R * 2);

        const ours = flyToPlace(camera, scene, first, 1000);
        frame();
        const other = flyGeospatialCameraToAsync(camera, scene, { radius: R * 3, durationMs: 500 });

        expect(await settle(ours, frame)).toBe(false);
        await settle(other, frame);
    });

    it("resolves true for a centre near the pole (the camera clamps it)", async () => {
        const camera = createGeospatialCamera({ planetRadius: R });
        const { scene, frame } = makeScene();
        const place = placeAt(89.95, 40, 0.1, 0.2, R * 0.5);

        expect(await settle(flyToPlace(camera, scene, place, 500), frame)).toBe(true);
    });
});
