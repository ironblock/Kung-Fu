import { describe, expect, it } from "vitest";
import { createGeospatialCamera, flyGeospatialCameraToAsync } from "@babylonjs/lite";
import type { SceneContext } from "@babylonjs/lite";
import { flyToPlace, type Place } from "./fly-to-place";

const PLANET_RADIUS = 6_400_000;

function makeScene() {
    const hooks: Array<(dt: number) => void> = [];
    const scene = { _beforeRender: hooks } as unknown as SceneContext;
    const tick = (ms: number) => {
        for (const h of [...hooks]) h(ms);
    };
    return { scene, tick };
}

const placeA: Place = {
    yaw: 0.5,
    pitch: 0.3,
    radius: 1_000_000,
    center: { x: PLANET_RADIUS, y: 0, z: 0 },
};
const placeB: Place = {
    yaw: -1.2,
    pitch: 0.8,
    radius: 500_000,
    center: { x: 0, y: PLANET_RADIUS, z: 0 },
};

/** Run frames until the promise settles, with a cap so a bug cannot hang the test. */
async function runUntilSettled<T>(p: Promise<T>, tick: (ms: number) => void): Promise<T> {
    let done = false;
    let value: T | undefined;
    p.then((v) => {
        done = true;
        value = v;
    });
    for (let i = 0; i < 10_000 && !done; i++) {
        tick(16);
        await Promise.resolve();
    }
    if (!done) throw new Error("promise did not settle");
    return value as T;
}

describe("flyToPlace", () => {
    it("resolves true when the flight reaches the place", async () => {
        const camera = createGeospatialCamera({ planetRadius: PLANET_RADIUS });
        const { scene, tick } = makeScene();

        const arrived = await runUntilSettled(flyToPlace(camera, scene, placeA, 500), tick);

        expect(arrived).toBe(true);
        expect(camera.radius).toBeCloseTo(placeA.radius, 3);
    });

    it("resolves false when another fly-to interrupts the flight", async () => {
        const camera = createGeospatialCamera({ planetRadius: PLANET_RADIUS });
        const { scene, tick } = makeScene();

        const first = flyToPlace(camera, scene, placeA, 1000);
        // Advance partway, then start a second flight through the library directly.
        for (let i = 0; i < 5; i++) tick(16);
        const second = flyGeospatialCameraToAsync(camera, scene, {
            yaw: placeB.yaw,
            pitch: placeB.pitch,
            radius: placeB.radius,
            center: placeB.center,
            durationMs: 500,
        });

        const firstResult = await runUntilSettled(first, tick);
        await runUntilSettled(second, tick);

        expect(firstResult).toBe(false);
    });

    it("resolves false for a flight that is interrupted by a flyToPlace call", async () => {
        const camera = createGeospatialCamera({ planetRadius: PLANET_RADIUS });
        const { scene, tick } = makeScene();

        const first = flyToPlace(camera, scene, placeA, 1000);
        for (let i = 0; i < 5; i++) tick(16);
        const second = flyToPlace(camera, scene, placeB, 500);

        expect(await runUntilSettled(first, tick)).toBe(false);
        expect(await runUntilSettled(second, tick)).toBe(true);
    });
});
