import { describe, it, expect } from "vitest";
import { createGeospatialCamera, setGeospatialOrientation } from "@babylonjs/lite";
import { tiltGlobeCamera } from "./globe-tilt";

const R = 6371000;
const snap = (c: any) => JSON.stringify({ c: c.center, y: c.yaw, r: c.radius });

describe("tiltGlobeCamera", () => {
  for (const p of [0.1, 0.5, 1.2]) {
    it(`fresh camera, pitch ${p}`, () => {
      const cam: any = createGeospatialCamera({ planetRadius: R });
      const before = snap(cam);
      tiltGlobeCamera(cam, p);
      expect(cam.pitch).toBeCloseTo(p, 12);
      expect(snap(cam)).toBe(before);
      for (const r of [R * 0.5, R * 1.5, R * 3, R * 4, R * 0.05, R * 2.5]) {
        cam.radius = r;
        expect(cam.pitch).toBeCloseTo(p, 9);
      }
    });
  }
  it("keeps zoom/heading/centre after tilt on an oriented camera", () => {
    const cam: any = createGeospatialCamera({ planetRadius: R });
    setGeospatialOrientation(cam, { yaw: 0.7, pitch: 0.2, radius: R * 1.3, center: { x: R, y: 0, z: 0 } as any });
    const before = { r: cam.radius, y: cam.yaw, c: JSON.stringify(cam.center) };
    tiltGlobeCamera(cam, 0.9);
    expect(cam.pitch).toBeCloseTo(0.9, 12);
    expect(cam.radius).toBeCloseTo(before.r, 6);
    expect(cam.yaw).toBeCloseTo(before.y, 12);
    expect(JSON.stringify(cam.center)).toBe(before.c);
  });
});
