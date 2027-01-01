import { describe, expect, it } from "vitest";
import {
    attachGeospatialControls,
    createGeospatialCamera,
    flyGeospatialCameraToAsync,
    setGeospatialOrientation,
} from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";
import { flyToPlace, type Place } from "./fly-to-place";

const PLANET = 6_378_137;

/** Minimal stand-in for a scene: only the render-loop hooks the camera code uses. */
function makeScene() {
    const scene = { _beforeRender: [] as Array<(d: number) => void>, _disposables: [] as Array<() => void> };
    const frame = (deltaMs = 16) => {
        // Same loop shape as scene-core's _update.
        for (const cb of scene._beforeRender) cb(deltaMs);
    };
    const dispose = () => {
        scene._disposables.splice(0).forEach((fn) => fn());
        scene._beforeRender.length = 0;
    };
    return { scene, asScene: scene as unknown as SceneContext, frame, dispose };
}

function makeCamera(): GeospatialCamera {
    const camera = createGeospatialCamera({ planetRadius: PLANET });
    setGeospatialOrientation(camera, { yaw: 0, pitch: 0.3, radius: 2_000_000, center: { x: PLANET, y: 0, z: 0 } });
    return camera;
}

// Paris-ish (lat 48.86°, lon 2.35°), ECEF with z toward the north pole.
const lat = (48.86 * Math.PI) / 180;
const lon = (2.35 * Math.PI) / 180;
const paris: Place = {
    yaw: 1.2,
    pitch: 0.5,
    radius: 50_000,
    center: { x: PLANET * Math.cos(lat) * Math.cos(lon), y: PLANET * Math.cos(lat) * Math.sin(lon), z: PLANET * Math.sin(lat) },
};
const tokyo: Place = { yaw: -0.4, pitch: 0.2, radius: 80_000, center: { x: 0, y: PLANET, z: 0 } };

const flush = () => new Promise<void>((r) => setTimeout(r, 0));

function settledState<T>(p: Promise<T>) {
    const s: { done: boolean; value?: T } = { done: false };
    p.then((v) => {
        s.done = true;
        s.value = v;
    });
    return s;
}

describe("flyToPlace", () => {
    it("resolves true and lands on the place when the flight completes", async () => {
        const { asScene, frame, scene } = makeScene();
        const camera = makeCamera();
        const s = settledState(flyToPlace(camera, asScene, paris, 100));
        for (let i = 0; i < 5; i++) frame(16);
        await flush();
        expect(s.done).toBe(false);
        for (let i = 0; i < 5; i++) frame(16);
        await flush();
        expect(s.value).toBe(true);
        expect(camera.yaw).toBeCloseTo(paris.yaw, 9);
        expect(camera.pitch).toBeCloseTo(paris.pitch, 9);
        expect(camera.radius).toBeCloseTo(paris.radius, 6);
        expect(camera.center.x).toBeCloseTo(paris.center.x, 3);
        expect(camera.center.y).toBeCloseTo(paris.center.y, 3);
        expect(camera.center.z).toBeCloseTo(paris.center.z, 3);
        expect(scene._beforeRender).toHaveLength(0);
        expect(scene._disposables).toHaveLength(0);
        expect((camera as { _cancelFly?: unknown })._cancelFly).toBeUndefined();
    });

    it("resolves false when another flyToPlace starts", async () => {
        const { asScene, frame } = makeScene();
        const camera = makeCamera();
        const first = flyToPlace(camera, asScene, paris, 200);
        frame(16);
        const second = flyToPlace(camera, asScene, tokyo, 100);
        for (let i = 0; i < 10; i++) frame(16);
        expect(await first).toBe(false);
        expect(await second).toBe(true);
        expect(camera.yaw).toBeCloseTo(tokyo.yaw, 9);
    });

    it("resolves false when the library's fly-to is called directly", async () => {
        const { asScene, frame } = makeScene();
        const camera = makeCamera();
        const p = flyToPlace(camera, asScene, paris, 200);
        frame(16);
        const other = flyGeospatialCameraToAsync(camera, asScene, { radius: 100_000, durationMs: 50 });
        for (let i = 0; i < 10; i++) frame(16);
        await other;
        expect(await p).toBe(false);
    });

    it("resolves false when a newer flight starts before the first frame", async () => {
        const { asScene, frame } = makeScene();
        const camera = makeCamera();
        const p = flyToPlace(camera, asScene, paris, 100);
        const q = flyToPlace(camera, asScene, tokyo, 100);
        for (let i = 0; i < 10; i++) frame(16);
        expect(await p).toBe(false);
        expect(await q).toBe(true);
    });

    it("stays true if something cancels after it finished but before the promise callbacks ran", async () => {
        const { asScene, frame, scene } = makeScene();
        const camera = makeCamera();
        const p = flyToPlace(camera, asScene, paris, 16);
        // A later hook in the same frame calls _cancelFly, as the controls do on input.
        scene._beforeRender.push(() => (camera as { _cancelFly?: () => void })._cancelFly?.());
        frame(16);
        expect(await p).toBe(true);
    });

    it("resolves false when the scene is disposed mid-flight", async () => {
        const { asScene, frame, dispose } = makeScene();
        const camera = makeCamera();
        const p = flyToPlace(camera, asScene, paris, 200);
        frame(16);
        dispose();
        expect(await p).toBe(false);
    });

    it("treats NaN or negative durations as an immediate flight", async () => {
        const { asScene, frame } = makeScene();
        const camera = makeCamera();
        const p = flyToPlace(camera, asScene, paris, Number.NaN);
        frame(16);
        expect(await p).toBe(true);
        expect(camera.radius).toBeCloseTo(paris.radius, 6);
        const q = flyToPlace(camera, asScene, tokyo, -5);
        frame(16);
        expect(await q).toBe(true);
        expect(Number.isFinite(camera.yaw)).toBe(true);
    });

    it("never rejects, even on bad input", async () => {
        const { asScene } = makeScene();
        const camera = makeCamera();
        await expect(flyToPlace(camera, asScene, null as unknown as Place, 100)).resolves.toBe(false);
    });

    it("resolves false when a wheel zoom through attachGeospatialControls interrupts it", async () => {
        const g = globalThis as { window?: EventTarget };
        const hadWindow = "window" in g;
        g.window ??= new EventTarget();
        const canvas = Object.assign(new EventTarget(), {
            width: 800,
            height: 600,
            getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }),
            setPointerCapture() {},
            releasePointerCapture() {},
        });
        const { asScene, frame } = makeScene();
        const camera = makeCamera();
        const detach = attachGeospatialControls(camera, canvas as unknown as HTMLCanvasElement, asScene);
        try {
            const p = flyToPlace(camera, asScene, paris, 300);
            frame(16);
            const wheel = Object.assign(new Event("wheel", { cancelable: true }), {
                deltaY: 100,
                deltaX: 0,
                clientX: 400,
                clientY: 300,
            });
            canvas.dispatchEvent(wheel);
            for (let i = 0; i < 30; i++) frame(16);
            expect(await p).toBe(false);
        } finally {
            detach();
            if (!hadWindow) delete g.window;
        }
    });
});
