import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
    attachGeospatialControls,
    createGeospatialCamera,
    flyGeospatialCameraToAsync,
} from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";
import { flyToPlace, type Place } from "./fly-to-place";

const R = 6371000;
const FRAME = 1000 / 60;

type Hook = (deltaMs: number) => void;

function makeScene(): { scene: SceneContext; hooks: Hook[] } {
    const hooks: Hook[] = [];
    const scene = { _beforeRender: hooks } as unknown as SceneContext;
    return { scene, hooks };
}

function tick(hooks: Hook[], ms = FRAME): void {
    for (const h of [...hooks]) h(ms);
}

function placeAt(lat: number, lon: number, yaw: number, pitch: number, radius: number): Place {
    return {
        yaw,
        pitch,
        radius,
        center: { x: R * Math.cos(lat) * Math.cos(lon), y: R * Math.cos(lat) * Math.sin(lon), z: R * Math.sin(lat) },
    };
}

function angleDiff(a: number, b: number): number {
    const d = a - b;
    return Math.abs(d - 2 * Math.PI * Math.round(d / (2 * Math.PI)));
}

function expectAt(camera: GeospatialCamera, place: Place): void {
    expect(angleDiff(camera.yaw, place.yaw)).toBeLessThan(1e-6);
    expect(Math.abs(camera.pitch - place.pitch)).toBeLessThan(1e-6);
    expect(Math.abs(camera.radius - place.radius)).toBeLessThan(1e-3);
    const dx = camera.center.x - place.center.x;
    const dy = camera.center.y - place.center.y;
    const dz = camera.center.z - place.center.z;
    expect(Math.hypot(dx, dy, dz)).toBeLessThan(1e-3 * R);
}

describe("flyToPlace", () => {
    let camera: GeospatialCamera;
    let scene: SceneContext;
    let hooks: Hook[];
    const target = placeAt(0.5, 0.7, 1.0, 0.5, 5e6);

    beforeEach(() => {
        camera = createGeospatialCamera({ planetRadius: R });
        ({ scene, hooks } = makeScene());
    });

    it("resolves true and lands on the place when the flight runs to the end", async () => {
        const p = flyToPlace(camera, scene, target, 1000);
        for (let i = 0; i < 200 && hooks.length > 0; i++) tick(hooks);
        expect(await p).toBe(true);
        expectAt(camera, target);
    });

    it("resolves false when a newer flyToPlace starts mid-flight", async () => {
        const first = flyToPlace(camera, scene, target, 1000);
        for (let i = 0; i < 10; i++) tick(hooks);
        const second = flyToPlace(camera, scene, placeAt(-0.3, 2.0, 2.5, 0.3, 4e6), 500);
        expect(await first).toBe(false);
        for (let i = 0; i < 200 && hooks.length > 0; i++) tick(hooks);
        expect(await second).toBe(true);
    });

    it("resolves false when the library's flyGeospatialCameraToAsync interrupts it", async () => {
        const p = flyToPlace(camera, scene, target, 1000);
        for (let i = 0; i < 10; i++) tick(hooks);
        void flyGeospatialCameraToAsync(camera, scene, { radius: 3e6, durationMs: 200 });
        expect(await p).toBe(false);
    });

    it("resolves false when wheel input with nonzero deltaY stops it", async () => {
        const listeners: Record<string, (e: unknown) => void> = {};
        const canvas = {
            getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }),
            width: 800,
            height: 600,
            addEventListener: (ev: string, h: (e: unknown) => void) => (listeners[ev] = h),
            removeEventListener: () => {},
            setPointerCapture: () => {},
            releasePointerCapture: () => {},
        } as unknown as HTMLCanvasElement;
        (globalThis as { window?: unknown }).window = { addEventListener: () => {}, removeEventListener: () => {} };
        try {
            const dispose = attachGeospatialControls(camera, canvas, scene);
            const p = flyToPlace(camera, scene, target, 1000);
            for (let i = 0; i < 10; i++) tick(hooks);
            listeners.wheel({ clientX: 400, clientY: 300, deltaY: 120, preventDefault: () => {} });
            tick(hooks);
            expect(await p).toBe(false);
            expect(camera.yaw).not.toBeCloseTo(target.yaw, 3);
            dispose();
        } finally {
            delete (globalThis as { window?: unknown }).window;
        }
    });

    it("keeps flying when wheel input has deltaY 0 (sideways scroll)", async () => {
        const listeners: Record<string, (e: unknown) => void> = {};
        const canvas = {
            getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }),
            width: 800,
            height: 600,
            addEventListener: (ev: string, h: (e: unknown) => void) => (listeners[ev] = h),
            removeEventListener: () => {},
            setPointerCapture: () => {},
            releasePointerCapture: () => {},
        } as unknown as HTMLCanvasElement;
        (globalThis as { window?: unknown }).window = { addEventListener: () => {}, removeEventListener: () => {} };
        try {
            const dispose = attachGeospatialControls(camera, canvas, scene);
            const p = flyToPlace(camera, scene, target, 1000);
            for (let i = 0; i < 10; i++) tick(hooks);
            listeners.wheel({ clientX: 400, clientY: 300, deltaY: 0, preventDefault: () => {} });
            for (let i = 0; i < 200 && hooks.length > 0; i++) tick(hooks);
            expect(await p).toBe(true);
            expectAt(camera, target);
            dispose();
        } finally {
            delete (globalThis as { window?: unknown }).window;
        }
    });

    it("never rejects, even with a NaN duration", async () => {
        const p = flyToPlace(camera, scene, target, Number.NaN);
        tick(hooks);
        expect(await p).toBe(true);
    });
});
