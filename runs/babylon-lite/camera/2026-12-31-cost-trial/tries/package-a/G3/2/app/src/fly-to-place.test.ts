import { describe, expect, it } from "vitest";
import {
  createGeospatialCamera,
  flyGeospatialCameraToAsync,
} from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";
import { flyToPlace, type Place } from "./fly-to-place";

const PLANET_RADIUS = 6_371_000;

/** Minimal stand-in for a scene: the fly-to only needs the render-loop callback list. */
function makeScene() {
  const beforeRender: Array<(deltaMs: number) => void> = [];
  const scene = { _beforeRender: beforeRender } as unknown as SceneContext;
  /** Run one frame of the render loop. */
  const frame = (deltaMs = 16) => {
    for (const cb of [...beforeRender]) cb(deltaMs);
  };
  return { scene, frame };
}

const placeA: Place = {
  yaw: 0.5,
  pitch: 0.6,
  radius: PLANET_RADIUS * 0.5,
  center: { x: PLANET_RADIUS, y: 0, z: 0 },
};

const placeB: Place = {
  yaw: -1.2,
  pitch: 0.3,
  radius: PLANET_RADIUS * 1.5,
  center: { x: 0, y: PLANET_RADIUS, z: 0 },
};

function settle(p: Promise<unknown>, frame: () => void): Promise<unknown> {
  // Pump frames until the promise settles, bounded so a bug cannot hang the test.
  let done = false;
  p.then(() => (done = true));
  return (async () => {
    for (let i = 0; i < 10_000 && !done; i++) {
      frame();
      await Promise.resolve();
    }
    return p;
  })();
}

describe("flyToPlace", () => {
  it("resolves true and lands on the place when the flight completes", async () => {
    const camera: GeospatialCamera = createGeospatialCamera({ planetRadius: PLANET_RADIUS });
    const { scene, frame } = makeScene();

    const result = await settle(flyToPlace(camera, scene, placeA, 500), frame);

    expect(result).toBe(true);
    expect(camera.radius).toBeCloseTo(placeA.radius, 3);
    expect(camera.yaw).toBeCloseTo(placeA.yaw, 6);
    expect(camera.pitch).toBeCloseTo(placeA.pitch, 6);
  });

  it("does not resolve before the flight has had time to run", async () => {
    const camera = createGeospatialCamera({ planetRadius: PLANET_RADIUS });
    const { scene, frame } = makeScene();
    let settled = false;
    const p = flyToPlace(camera, scene, placeA, 1000).then((r) => {
      settled = true;
      return r;
    });
    frame(100);
    await Promise.resolve();
    expect(settled).toBe(false);
    const result = await settle(p, frame);
    expect(result).toBe(true);
  });

  it("resolves false when a later flyToPlace interrupts it, and the later one resolves true", async () => {
    const camera = createGeospatialCamera({ planetRadius: PLANET_RADIUS });
    const { scene, frame } = makeScene();

    const first = flyToPlace(camera, scene, placeA, 1000);
    frame(100);
    const second = flyToPlace(camera, scene, placeB, 300);

    expect(await settle(first, frame)).toBe(false);
    expect(await settle(second, frame)).toBe(true);
    expect(camera.yaw).toBeCloseTo(placeB.yaw, 6);
  });

  it("resolves false when the library's fly-to interrupts it", async () => {
    const camera = createGeospatialCamera({ planetRadius: PLANET_RADIUS });
    const { scene, frame } = makeScene();

    const mine = flyToPlace(camera, scene, placeA, 1000);
    frame(100);
    const other = flyGeospatialCameraToAsync(camera, scene, { ...placeB, durationMs: 300 });

    expect(await settle(mine, frame)).toBe(false);
    await settle(other, frame);
  });

  it("resolves false, and does not reject, when the camera is unusable", async () => {
    const { scene } = makeScene();
    const result = await flyToPlace(null as unknown as GeospatialCamera, scene, placeA, 100);
    expect(result).toBe(false);
  });
});
