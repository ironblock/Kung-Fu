import { afterEach, describe, expect, it, vi } from "vitest";
import {
  attachGeospatialControls,
  createGeospatialCamera,
  flyGeospatialCameraToAsync,
} from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";
import { flyToPlace, type Place } from "./fly-to-place.ts";

const R = 6_371_000;

type Hook = (deltaMs: number) => void;

function makeScene(): { scene: SceneContext; hooks: Hook[] } {
  const hooks: Hook[] = [];
  return { scene: { _beforeRender: hooks } as unknown as SceneContext, hooks };
}

/** One render frame: the same `for...of` loop the library's scene uses. */
async function frame(hooks: Hook[], deltaMs = 16): Promise<void> {
  for (const cb of hooks) cb(deltaMs);
  // Let promise continuations run, as they would between real frames.
  await new Promise((r) => setTimeout(r, 0));
}

function latLonPlace(latDeg: number, lonDeg: number, yaw: number, pitch: number, radius: number): Place {
  const lat = (latDeg * Math.PI) / 180;
  const lon = (lonDeg * Math.PI) / 180;
  return {
    yaw,
    pitch,
    radius,
    center: {
      x: R * Math.cos(lat) * Math.cos(lon),
      y: R * Math.cos(lat) * Math.sin(lon),
      z: R * Math.sin(lat),
    },
  };
}

/** Run frames until `promise` settles; return its value. */
async function runUntilSettled<T>(hooks: Hook[], promise: Promise<T>, maxFrames = 2000): Promise<T> {
  let settled = false;
  let value: T | undefined;
  promise.then((v) => {
    settled = true;
    value = v;
  });
  for (let i = 0; i < maxFrames && !settled; i++) await frame(hooks);
  expect(settled).toBe(true);
  return value as T;
}

function fakeCanvas(): HTMLCanvasElement {
  const target = new EventTarget();
  return Object.assign(target, {
    width: 800,
    height: 600,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600, right: 800, bottom: 600, x: 0, y: 0, toJSON() {} }),
    setPointerCapture() {},
    releasePointerCapture() {},
  }) as unknown as HTMLCanvasElement;
}

function wheel(canvas: HTMLCanvasElement, deltaY: number, deltaX = 0): void {
  const ev = Object.assign(new Event("wheel", { cancelable: true }), {
    deltaX,
    deltaY,
    clientX: 400,
    clientY: 300,
  });
  canvas.dispatchEvent(ev);
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("flyToPlace", () => {
  it("resolves true and leaves the camera at the place when the flight completes", async () => {
    const camera: GeospatialCamera = createGeospatialCamera({ planetRadius: R });
    const { scene, hooks } = makeScene();
    const place = latLonPlace(20, 10, 0.3, 0.5, 1_000_000);

    const result = await runUntilSettled(hooks, flyToPlace(camera, scene, place, 500));

    expect(result).toBe(true);
    expect(camera.radius).toBeCloseTo(place.radius, 3);
    expect(camera.pitch).toBeCloseTo(place.pitch, 9);
    expect(camera.yaw).toBeCloseTo(place.yaw, 9);
    expect(Math.hypot(camera.center.x - place.center.x, camera.center.y - place.center.y, camera.center.z - place.center.z)).toBeLessThan(1e-3);
  });

  it("resolves false when another fly-to from elsewhere cuts it short", async () => {
    const camera = createGeospatialCamera({ planetRadius: R });
    const { scene, hooks } = makeScene();
    const place = latLonPlace(20, 10, 0.3, 0.5, 1_000_000);

    const mine = flyToPlace(camera, scene, place, 1000);
    for (let i = 0; i < 5; i++) await frame(hooks);
    const other = flyGeospatialCameraToAsync(camera, scene, {
      center: latLonPlace(-30, 120, 0, 0.2, 500_000).center,
      durationMs: 300,
    });

    expect(await runUntilSettled(hooks, mine)).toBe(false);
    await runUntilSettled(hooks, other);
  });

  it("resolves false when a second flyToPlace starts, and the second one reports its own result", async () => {
    const camera = createGeospatialCamera({ planetRadius: R });
    const { scene, hooks } = makeScene();
    const first = flyToPlace(camera, scene, latLonPlace(20, 10, 0.3, 0.5, 1_000_000), 1000);
    for (let i = 0; i < 5; i++) await frame(hooks);
    const secondPlace = latLonPlace(-10, 60, -1, 0.4, 2_000_000);
    const second = flyToPlace(camera, scene, secondPlace, 300);

    expect(await runUntilSettled(hooks, first)).toBe(false);
    expect(await runUntilSettled(hooks, second)).toBe(true);
  });

  it("resolves false when a wheel event with nonzero deltaY arrives during the flight", async () => {
    const camera = createGeospatialCamera({ planetRadius: R });
    const { scene, hooks } = makeScene();
    vi.stubGlobal("window", new EventTarget());
    const canvas = fakeCanvas();
    attachGeospatialControls(camera, canvas, scene);

    const p = flyToPlace(camera, scene, latLonPlace(20, 10, 0.3, 0.5, 1_000_000), 1000);
    for (let i = 0; i < 5; i++) await frame(hooks);
    wheel(canvas, -100);

    expect(await runUntilSettled(hooks, p)).toBe(false);
  });

  it("still resolves true when a sideways scroll (deltaY 0) arrives during the flight", async () => {
    const camera = createGeospatialCamera({ planetRadius: R });
    const { scene, hooks } = makeScene();
    vi.stubGlobal("window", new EventTarget());
    const canvas = fakeCanvas();
    attachGeospatialControls(camera, canvas, scene);

    const place = latLonPlace(20, 10, 0.3, 0.5, 1_000_000);
    const p = flyToPlace(camera, scene, place, 500);
    for (let i = 0; i < 5; i++) await frame(hooks);
    wheel(canvas, 0, 120);

    expect(await runUntilSettled(hooks, p)).toBe(true);
  });

  it("treats a yaw target across the ±π seam as reached", async () => {
    const camera = createGeospatialCamera({ planetRadius: R });
    const { scene, hooks } = makeScene();
    const place = latLonPlace(0, 0, 3.1, 0.4, 2_000_000);
    camera.yaw = -3.1; // shortest path to 3.1 crosses the seam

    expect(await runUntilSettled(hooks, flyToPlace(camera, scene, place, 400))).toBe(true);
  });

  it("treats a centre near a pole, which the library clamps, as reached", async () => {
    const camera = createGeospatialCamera({ planetRadius: R });
    const { scene, hooks } = makeScene();
    const place = latLonPlace(89.99, 30, 0, 0.3, 500_000);

    expect(await runUntilSettled(hooks, flyToPlace(camera, scene, place, 400))).toBe(true);
  });
});
