import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
    attachGeospatialControls,
    createGeospatialCamera,
    flyGeospatialCameraToAsync,
} from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";
import { flyToPlace, type Place } from "./fly-to-place";

const PLANET = 6_371_000;
const FRAME_MS = 16;

interface FakeScene {
    _beforeRender: Array<(deltaMs: number) => void>;
}

/** Run one frame the way the engine does: a for-of over the live hook list. */
function frame(scene: FakeScene, deltaMs = FRAME_MS): void {
    for (const cb of scene._beforeRender) cb(deltaMs);
}

function runFrames(scene: FakeScene, n: number): void {
    for (let i = 0; i < n; i++) frame(scene);
}

function makeCamera(): GeospatialCamera {
    return createGeospatialCamera({ planetRadius: PLANET });
}

function placeAt(lat: number, lon: number, yaw: number, pitch: number, radius: number): Place {
    const c = Math.cos(lat);
    return {
        yaw,
        pitch,
        radius,
        center: { x: PLANET * c * Math.cos(lon), y: PLANET * c * Math.sin(lon), z: PLANET * Math.sin(lat) },
    };
}

const PARIS = placeAt(0.85, 0.04, 0.5, 0.6, 2_000_000);
const TOKYO = placeAt(0.62, 2.44, -1.2, 0.3, 1_500_000);

function makeCanvas() {
    const canvas = new EventTarget() as EventTarget & {
        getBoundingClientRect: () => { left: number; top: number; width: number; height: number };
        setPointerCapture: () => void;
        releasePointerCapture: () => void;
        width: number;
        height: number;
    };
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 800, height: 600 });
    canvas.setPointerCapture = () => {};
    canvas.releasePointerCapture = () => {};
    canvas.width = 800;
    canvas.height = 600;
    return canvas;
}

function wheel(canvas: EventTarget, deltaY: number): void {
    const ev = new Event("wheel") as Event & { deltaY: number; clientX: number; clientY: number };
    ev.deltaY = deltaY;
    ev.clientX = 400;
    ev.clientY = 300;
    canvas.dispatchEvent(ev);
}

function samePose(camera: GeospatialCamera, place: Place): boolean {
    const dy = Math.abs(Math.atan2(Math.sin(camera.yaw - place.yaw), Math.cos(camera.yaw - place.yaw)));
    return (
        dy < 1e-6 &&
        Math.abs(camera.pitch - place.pitch) < 1e-6 &&
        Math.abs(camera.radius - place.radius) < 1e-3 &&
        Math.hypot(camera.center.x - place.center.x, camera.center.y - place.center.y, camera.center.z - place.center.z) < 1e-3
    );
}

describe("flyToPlace", () => {
    let scene: FakeScene;
    beforeEach(() => {
        scene = { _beforeRender: [] };
        vi.stubGlobal("window", new EventTarget());
    });
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("resolves true and lands on the place when the flight completes", async () => {
        const camera = makeCamera();
        const p = flyToPlace(camera, scene as unknown as SceneContext, PARIS, 1000);
        runFrames(scene, 200);
        await expect(p).resolves.toBe(true);
        expect(samePose(camera, PARIS)).toBe(true);
        expect(scene._beforeRender.length).toBe(0);
    });

    it("resolves true without any frames when the camera is already at the place", async () => {
        const camera = makeCamera();
        const scene2 = scene as unknown as SceneContext;
        const first = flyToPlace(camera, scene2, PARIS, 1000);
        runFrames(scene, 200);
        await first;
        const again = flyToPlace(camera, scene2, PARIS, 1000);
        runFrames(scene, 200);
        await expect(again).resolves.toBe(true);
    });

    it("resolves false when a newer flyToPlace interrupts it", async () => {
        const camera = makeCamera();
        const s = scene as unknown as SceneContext;
        const first = flyToPlace(camera, s, PARIS, 1000);
        runFrames(scene, 10);
        const second = flyToPlace(camera, s, TOKYO, 500);
        await expect(first).resolves.toBe(false);
        runFrames(scene, 200);
        await expect(second).resolves.toBe(true);
        expect(samePose(camera, TOKYO)).toBe(true);
    });

    it("resolves false when a library flyGeospatialCameraToAsync interrupts it", async () => {
        const camera = makeCamera();
        const s = scene as unknown as SceneContext;
        const first = flyToPlace(camera, s, PARIS, 1000);
        runFrames(scene, 10);
        const other = flyGeospatialCameraToAsync(camera, s, { yaw: 0, pitch: 0.2, radius: 3_000_000, durationMs: 300 });
        await expect(first).resolves.toBe(false);
        runFrames(scene, 200);
        await other;
    });

    it("resolves false when a wheel event with nonzero deltaY stops it", async () => {
        const camera = makeCamera();
        const canvas = makeCanvas();
        const s = scene as unknown as SceneContext;
        const detach = attachGeospatialControls(camera, canvas as unknown as HTMLCanvasElement, s);
        const p = flyToPlace(camera, s, PARIS, 1000);
        runFrames(scene, 10);
        wheel(canvas, 100);
        frame(scene);
        await expect(p).resolves.toBe(false);
        expect(samePose(camera, PARIS)).toBe(false);
        detach();
    });

    it("keeps flying through a sideways wheel event with deltaY 0", async () => {
        const camera = makeCamera();
        const canvas = makeCanvas();
        const s = scene as unknown as SceneContext;
        const detach = attachGeospatialControls(camera, canvas as unknown as HTMLCanvasElement, s);
        const p = flyToPlace(camera, s, PARIS, 1000);
        runFrames(scene, 10);
        wheel(canvas, 0);
        runFrames(scene, 200);
        await expect(p).resolves.toBe(true);
        expect(samePose(camera, PARIS)).toBe(true);
        detach();
    });

    it("resolves false when the flight is cut short partway through", async () => {
        const camera = makeCamera();
        const s = scene as unknown as SceneContext;
        const p = flyToPlace(camera, s, PARIS, 1000);
        runFrames(scene, 30);
        const other = flyGeospatialCameraToAsync(camera, s, { radius: camera.radius, durationMs: 1 });
        await expect(p).resolves.toBe(false);
        runFrames(scene, 5);
        await other;
    });

    it("never rejects, even when given a bad camera", async () => {
        const bad = null as unknown as GeospatialCamera;
        await expect(flyToPlace(bad, scene as unknown as SceneContext, PARIS, 100)).resolves.toBe(false);
    });
});
