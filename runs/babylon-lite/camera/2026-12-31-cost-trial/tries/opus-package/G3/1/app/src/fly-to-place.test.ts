import { describe, expect, it } from "vitest";
import { createGeospatialCamera, flyGeospatialCameraToAsync, onSceneDispose } from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";
import { flyToPlace, type Place } from "./fly-to-place";

const PLANET = 6_000;

/** The parts of a scene the fly-to code uses: the per-frame list and the dispose list. */
function makeScene() {
    const scene = { _beforeRender: [] as Array<(d: number) => void>, _disposables: [] as Array<() => void>, _z: false };
    const frame = (ms = 16) => {
        for (const cb of scene._beforeRender) cb(ms);
    };
    // Same order of steps as `disposeScene`: dispose callbacks, then clear the frame list.
    const dispose = () => {
        scene._z = true;
        scene._disposables.splice(0).forEach((fn) => fn());
        scene._beforeRender.length = 0;
    };
    return { scene: scene as unknown as SceneContext, raw: scene, frame, dispose };
}

function makeCamera(): GeospatialCamera {
    return createGeospatialCamera({ planetRadius: PLANET });
}

const place: Place = { yaw: 1, pitch: 0.5, radius: 2_000, center: { x: 0, y: PLANET, z: 0 } };
const other: Place = { yaw: -1, pitch: 0.3, radius: 3_000, center: { x: 0, y: 0, z: PLANET * 0.9 } };

const tick = () => new Promise((r) => setTimeout(r, 0));

async function state<T>(p: Promise<T>): Promise<T | "pending"> {
    await tick();
    return Promise.race([p, Promise.resolve("pending" as const)]);
}

describe("flyToPlace", () => {
    it("resolves true and leaves the camera at the place when the flight completes", async () => {
        const { scene, raw, frame } = makeScene();
        const camera = makeCamera();
        const p = flyToPlace(camera, scene, place, 100);
        frame(50);
        expect(await state(p)).toBe("pending");
        frame(50);
        expect(await p).toBe(true);
        expect(camera.yaw).toBeCloseTo(place.yaw, 9);
        expect(camera.pitch).toBeCloseTo(place.pitch, 9);
        expect(camera.radius).toBeCloseTo(place.radius, 9);
        expect(camera.center.y).toBeCloseTo(PLANET, 6);
        expect(raw._beforeRender).toHaveLength(0);
        expect((camera as any)._cancelFly).toBeUndefined();
        expect(raw._disposables).toHaveLength(0);
    });

    it("resolves false when a second flyToPlace starts, and the second one can still arrive", async () => {
        const { scene, frame } = makeScene();
        const camera = makeCamera();
        const a = flyToPlace(camera, scene, place, 100);
        frame(30);
        const b = flyToPlace(camera, scene, other, 100);
        expect(await a).toBe(false);
        frame(50);
        frame(50);
        expect(await b).toBe(true);
        expect(camera.radius).toBeCloseTo(other.radius, 9);
    });

    it("resolves false when the library fly-to is called directly (e.g. controls double-click)", async () => {
        const { scene, frame } = makeScene();
        const camera = makeCamera();
        const a = flyToPlace(camera, scene, place, 100);
        frame(30);
        const lib = flyGeospatialCameraToAsync(camera, scene, { radius: 4_000, durationMs: 100 });
        expect(await a).toBe(false);
        frame(100);
        await lib;
        expect(camera.radius).toBeCloseTo(4_000, 9);
    });

    it("resolves false when user input cancels the flight via _cancelFly", async () => {
        const { scene, frame } = makeScene();
        const camera = makeCamera();
        const a = flyToPlace(camera, scene, place, 100);
        frame(30);
        (camera as any)._cancelFly();
        expect(await a).toBe(false);
        const radiusAfterCancel = camera.radius;
        frame(100);
        expect(camera.radius).toBe(radiusAfterCancel);
    });

    it("stays true if another fly-to starts in the same frame the flight finished", async () => {
        const { scene, raw, frame } = makeScene();
        const camera = makeCamera();
        const a = flyToPlace(camera, scene, place, 100);
        // A later frame callback (like the controls tick) starts a new flight in the frame where
        // ours completes, before our promise callback has had a chance to run.
        let fired = false;
        const starter = () => {
            if (!fired && camera.radius === place.radius) {
                fired = true;
                void flyGeospatialCameraToAsync(camera, scene, { radius: 4_000, durationMs: 100 });
            }
        };
        frame(50);
        // The library's driver removes itself from the list during the loop, which skips the
        // callback right after it for that frame, so put a filler in that slot.
        raw._beforeRender.push(() => {}, starter);
        frame(50);
        expect(fired).toBe(true);
        expect(await a).toBe(true);
    });

    it("resolves false when the scene is disposed mid-flight", async () => {
        const { scene, frame, dispose } = makeScene();
        const camera = makeCamera();
        const a = flyToPlace(camera, scene, place, 100);
        frame(30);
        dispose();
        expect(await a).toBe(false);
        expect((camera as any)._cancelFly).toBeUndefined();
    });

    it("resolves false right away on an already-disposed scene", async () => {
        const { scene, raw, dispose } = makeScene();
        const camera = makeCamera();
        dispose();
        expect(await flyToPlace(camera, scene, place, 100)).toBe(false);
        expect(raw._beforeRender).toHaveLength(0);
    });

    it("a zero or NaN duration still completes on the next frame", async () => {
        for (const d of [0, Number.NaN]) {
            const { scene, frame } = makeScene();
            const camera = makeCamera();
            const a = flyToPlace(camera, scene, place, d);
            frame(16);
            expect(await a).toBe(true);
        }
    });

    it("works with the real onSceneDispose registration", () => {
        const { scene, raw } = makeScene();
        const stop = onSceneDispose(scene, () => {});
        expect(raw._disposables).toHaveLength(1);
        stop();
        expect(raw._disposables).toHaveLength(0);
    });
});
