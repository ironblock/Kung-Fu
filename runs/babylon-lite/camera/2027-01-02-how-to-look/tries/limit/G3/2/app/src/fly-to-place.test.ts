import { describe, expect, it } from "vitest";
import {
    createGeospatialCamera,
    flyGeospatialCameraToAsync,
    type GeospatialCamera,
    type SceneContext,
} from "@babylonjs/lite";
import { flyToPlace, type Place } from "./fly-to-place";

const R = 1000;

function makeScene() {
    const hooks: Array<(dt: number) => void> = [];
    const scene = { _beforeRender: hooks } as unknown as SceneContext;
    // Mirrors the library's per-frame walk (`for (const cb of ctx._beforeRender) cb(d)`).
    const frame = (dt = 16) => {
        for (const cb of hooks) cb(dt);
    };
    return { scene, frame, hooks };
}

/** Runs frames until `done` settles; drains microtasks between frames. */
async function runFrames(frame: () => void, isDone: () => boolean, maxFrames = 10000) {
    for (let i = 0; i < maxFrames && !isDone(); i++) {
        frame();
        await new Promise((r) => setImmediate(r));
    }
}

function track<T>(p: Promise<T>) {
    const box: { value?: T; settled: boolean } = { settled: false };
    p.then((v) => {
        box.value = v;
        box.settled = true;
    });
    return box;
}

const placeA: Place = {
    yaw: 0.7,
    pitch: 0.5,
    radius: 2500,
    center: { x: R * 0.6, y: R * 0.3, z: R * 0.74 },
};

const placeB: Place = {
    yaw: -1.2,
    pitch: 0.2,
    radius: 1800,
    center: { x: -R * 0.5, y: R * 0.5, z: R * 0.7 },
};

function newCamera(): GeospatialCamera {
    return createGeospatialCamera({ planetRadius: R });
}

describe("flyToPlace", () => {
    it("resolves true and leaves the camera at the place when the flight completes", async () => {
        const camera = newCamera();
        const { scene, frame, hooks } = makeScene();
        const box = track(flyToPlace(camera, scene, placeA, 500));

        await runFrames(frame, () => box.settled);

        expect(box.value).toBe(true);
        expect(camera.yaw).toBeCloseTo(placeA.yaw, 9);
        expect(camera.pitch).toBeCloseTo(placeA.pitch, 9);
        expect(camera.radius).toBeCloseTo(placeA.radius, 6);
        expect(camera.center.x).toBeCloseTo(placeA.center.x, 6);
        expect(camera.center.y).toBeCloseTo(placeA.center.y, 6);
        expect(camera.center.z).toBeCloseTo(placeA.center.z, 6);
        expect(hooks.length).toBe(0); // driver detached
    });

    it("resolves false when another flyToPlace interrupts it, and the new one completes", async () => {
        const camera = newCamera();
        const { scene, frame } = makeScene();
        const first = track(flyToPlace(camera, scene, placeA, 1000));

        for (let i = 0; i < 10; i++) {
            frame();
            await new Promise((r) => setImmediate(r));
        }
        const second = track(flyToPlace(camera, scene, placeB, 500));

        await runFrames(frame, () => first.settled && second.settled);

        expect(first.value).toBe(false);
        expect(second.value).toBe(true);
        expect(camera.yaw).toBeCloseTo(placeB.yaw, 9);
    });

    it("resolves false when a plain flyGeospatialCameraToAsync interrupts it", async () => {
        const camera = newCamera();
        const { scene, frame } = makeScene();
        const box = track(flyToPlace(camera, scene, placeA, 1000));

        for (let i = 0; i < 5; i++) {
            frame();
            await new Promise((r) => setImmediate(r));
        }
        const other = track(
            flyGeospatialCameraToAsync(camera, scene, { yaw: 2, pitch: 0.3, radius: 2000, durationMs: 100 }),
        );

        await runFrames(frame, () => box.settled && other.settled);

        expect(box.value).toBe(false);
    });

    it("resolves false when user input cancels the flight mid-way", async () => {
        const camera = newCamera();
        const { scene, frame } = makeScene();
        const box = track(flyToPlace(camera, scene, placeA, 1000));

        for (let i = 0; i < 5; i++) {
            frame();
            await new Promise((r) => setImmediate(r));
        }
        // Same effect the controls have on user input: they call the camera's cancel hook.
        (camera as unknown as { _cancelFly?: () => void })._cancelFly?.();

        await runFrames(frame, () => box.settled);

        expect(box.value).toBe(false);
    });

    it("reaches a place whose pitch is above the effective pitch limit at that radius", async () => {
        // At this radius the library clamps pitch below limits.pitchMax; a pitch that is
        // inside the static limits must still count as arrived once clamped.
        const camera = newCamera();
        const { scene, frame } = makeScene();
        const place: Place = { ...placeA, pitch: 1.5, radius: 3.5 * R };
        const box = track(flyToPlace(camera, scene, place, 300));

        await runFrames(frame, () => box.settled);

        expect(box.value).toBe(true);
    });

    it("never rejects, even when the flight cannot be started", async () => {
        const camera = newCamera();
        const brokenScene = { _beforeRender: null } as unknown as SceneContext;
        await expect(flyToPlace(camera, brokenScene, placeA, 100)).resolves.toBe(false);
    });
});
