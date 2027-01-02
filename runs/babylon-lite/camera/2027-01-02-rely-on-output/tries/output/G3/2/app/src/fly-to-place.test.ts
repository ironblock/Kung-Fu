import { describe, expect, it } from "vitest";
import { createGeospatialCamera } from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";
import { flyToPlace, type Place } from "./fly-to-place";

const PLANET = 6_371_000;

function makeScene() {
    const beforeRender: Array<(dt: number) => void> = [];
    const scene = { _beforeRender: beforeRender } as unknown as SceneContext;
    /** Run one frame: every registered render callback, in order. */
    const frame = (deltaMs: number) => {
        for (const cb of [...beforeRender]) cb(deltaMs);
    };
    return { scene, frame };
}

function makeCamera(): GeospatialCamera {
    return createGeospatialCamera({ planetRadius: PLANET });
}

const placeA: Place = {
    yaw: 0.4,
    pitch: 0.6,
    radius: PLANET * 0.5,
    center: { x: PLANET, y: 0, z: 0 },
};
const placeB: Place = {
    yaw: -1.0,
    pitch: 0.9,
    radius: PLANET * 0.3,
    center: { x: 0, y: PLANET, z: 0 },
};

/** Let the flight's async continuation run. */
const settle = () => new Promise<void>((r) => setTimeout(r, 0));

describe("flyToPlace", () => {
    it("resolves true when the flight runs to completion", async () => {
        const camera = makeCamera();
        const { scene, frame } = makeScene();
        const p = flyToPlace(camera, scene, placeA, 200);
        for (let i = 0; i < 20; i++) frame(50);
        await settle();
        expect(await p).toBe(true);
        expect(camera.yaw).toBeCloseTo(placeA.yaw, 6);
        expect(camera.pitch).toBeCloseTo(placeA.pitch, 6);
        expect(camera.radius).toBeCloseTo(placeA.radius, 3);
    });

    it("resolves false when a second fly-to interrupts it", async () => {
        const camera = makeCamera();
        const { scene, frame } = makeScene();
        const first = flyToPlace(camera, scene, placeA, 1000);
        frame(100);
        const second = flyToPlace(camera, scene, placeB, 200);
        expect(await first).toBe(false);
        for (let i = 0; i < 20; i++) frame(50);
        expect(await second).toBe(true);
    });

    it("resolves false when user input cancels the flight", async () => {
        const camera = makeCamera();
        const { scene, frame } = makeScene();
        const p = flyToPlace(camera, scene, placeA, 1000);
        frame(100);
        // Same call the library's controls make on user input.
        (camera as GeospatialCamera & { _cancelFly?: () => void })._cancelFly?.();
        expect(await p).toBe(false);
        for (let i = 0; i < 30; i++) frame(50);
    });

    it("clears its cancel hook after completion so later input is a no-op", async () => {
        const camera = makeCamera();
        const { scene, frame } = makeScene();
        const p = flyToPlace(camera, scene, placeA, 100);
        for (let i = 0; i < 10; i++) frame(50);
        expect(await p).toBe(true);
        await settle();
        expect((camera as GeospatialCamera & { _cancelFly?: unknown })._cancelFly).toBeUndefined();
    });

    it("never rejects", async () => {
        const camera = makeCamera();
        const { scene, frame } = makeScene();
        const p = flyToPlace(camera, scene, placeA, 0);
        frame(0);
        await expect(p).resolves.toBeTypeOf("boolean");
    });
});
