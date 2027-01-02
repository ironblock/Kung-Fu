import { describe, it, expect } from "vitest";
import { createGeospatialCamera, flyGeospatialCameraToAsync } from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";
import { flyToPlace, type Place } from "./fly-to-place";

const PLANET_RADIUS = 6_371_000;

/** The library's fly code only uses scene._beforeRender, so a plain object drives it without a GPU. */
function makeScene() {
    const callbacks: Array<(deltaMs: number) => void> = [];
    const scene = { _beforeRender: callbacks } as unknown as SceneContext;
    const tick = (frames: number, deltaMs = 16) => {
        for (let i = 0; i < frames; i++) {
            for (const cb of [...callbacks]) cb(deltaMs);
        }
    };
    const pending = () => callbacks.length;
    return { scene, tick, pending };
}

function makeCamera(): GeospatialCamera {
    return createGeospatialCamera({ planetRadius: PLANET_RADIUS });
}

const PARIS: Place = {
    yaw: 0.4,
    pitch: 0.9,
    radius: 500_000,
    center: { x: 4_200_000, y: 170_000, z: 4_780_000 },
};

const TOKYO: Place = {
    yaw: -1.2,
    pitch: 0.6,
    radius: 300_000,
    center: { x: -3_950_000, y: 3_350_000, z: 3_700_000 },
};

describe("flyToPlace", () => {
    it("resolves true and leaves the camera at the place when the flight completes", async () => {
        const camera = makeCamera();
        const { scene, tick, pending } = makeScene();

        const result = flyToPlace(camera, scene, PARIS, 1000);
        tick(100);
        expect(pending()).toBe(0);

        await expect(result).resolves.toBe(true);
        expect(camera.yaw).toBeCloseTo(PARIS.yaw, 6);
        expect(camera.pitch).toBeCloseTo(PARIS.pitch, 6);
        expect(camera.radius).toBeCloseTo(PARIS.radius, 0);
        expect(camera.center.x).toBeCloseTo(PARIS.center.x, -1);
        expect(camera.center.y).toBeCloseTo(PARIS.center.y, -1);
        expect(camera.center.z).toBeCloseTo(PARIS.center.z, -1);
    });

    it("resolves false when a later flyToPlace call starts before this one arrives", async () => {
        const camera = makeCamera();
        const { scene, tick } = makeScene();

        const first = flyToPlace(camera, scene, PARIS, 1000);
        tick(10); // part-way through the flight
        const second = flyToPlace(camera, scene, TOKYO, 1000);
        tick(100);

        await expect(first).resolves.toBe(false);
        await expect(second).resolves.toBe(true);
    });

    it("resolves false when a fly-to from elsewhere in the app interrupts the flight", async () => {
        const camera = makeCamera();
        const { scene, tick } = makeScene();

        const mine = flyToPlace(camera, scene, PARIS, 1000);
        tick(10);
        const other = flyGeospatialCameraToAsync(camera, scene, { radius: 900_000, durationMs: 1000 });
        tick(100);

        await expect(mine).resolves.toBe(false);
        await other;
        expect(camera.radius).toBeCloseTo(900_000, 0);
    });

    it("resolves false when a flight to a different target ends the flight early", async () => {
        const camera = makeCamera();
        const { scene, tick } = makeScene();

        const result = flyToPlace(camera, scene, PARIS, 1000);
        tick(5);
        const interrupting = flyGeospatialCameraToAsync(camera, scene, { yaw: -2.5, durationMs: 50 });
        tick(100);

        await expect(result).resolves.toBe(false);
        await interrupting;
    });

    it("resolves false without moving the camera when durationMs is not finite", async () => {
        const camera = makeCamera();
        const { scene, pending } = makeScene();
        const before = camera.yaw;

        await expect(flyToPlace(camera, scene, PARIS, Number.NaN)).resolves.toBe(false);
        await expect(flyToPlace(camera, scene, PARIS, Number.POSITIVE_INFINITY)).resolves.toBe(false);
        expect(pending()).toBe(0);
        expect(camera.yaw).toBe(before);
    });
});
