import { describe, it, expect } from "vitest";
import { createGeospatialCamera, computeLocalBasis, setGeospatialOrientation } from "@babylonjs/lite";
import { centerOnLatLon } from "./center-on";

const R = 6371;
const D = Math.PI / 180;

function basisAt(c: { x: number; y: number; z: number }) {
  const east = { x: 0, y: 0, z: 0 };
  const north = { x: 0, y: 0, z: 0 };
  const up = { x: 0, y: 0, z: 0 };
  computeLocalBasis(c, east, north, up);
  return { east, north, up };
}

function lookDir(cam: any) {
  const c = cam.center, p = cam.position;
  const d = { x: c.x - p.x, y: c.y - p.y, z: c.z - p.z };
  const l = Math.hypot(d.x, d.y, d.z);
  return { x: d.x / l, y: d.y / l, z: d.z / l };
}

const dot = (a: any, b: any) => a.x * b.x + a.y * b.y + a.z * b.z;

describe("centerOnLatLon", () => {
  it("lat 0 lon 0 is the initial centre", () => {
    const cam = createGeospatialCamera({ planetRadius: R });
    centerOnLatLon(cam, 0, 0);
    expect(cam.center.x).toBeCloseTo(R, 6);
    expect(Math.abs(cam.center.y)).toBeLessThan(1e-6);
    expect(Math.abs(cam.center.z)).toBeLessThan(1e-6);
  });

  it("centre lies on the sphere and round-trips lat/lon", () => {
    const cam = createGeospatialCamera({ planetRadius: R });
    for (const lat of [-80, -45, 0, 12.5, 60, 80]) {
      for (const lon of [-170, -90, 0, 33, 120, 179]) {
        centerOnLatLon(cam, lat, lon);
        const c = cam.center;
        expect(Math.hypot(c.x, c.y, c.z)).toBeCloseTo(R, 6);
        expect(Math.asin(c.z / R) / D).toBeCloseTo(lat, 6);
        expect(Math.atan2(-c.y, c.x) / D).toBeCloseTo(lon, 6);
      }
    }
  });

  it("moves east/north along the library's own basis", () => {
    const cam = createGeospatialCamera({ planetRadius: R });
    const eps = 1e-4;
    for (const lat of [-80, -30, 0, 45, 80]) {
      for (const lon of [-120, 0, 75]) {
        centerOnLatLon(cam, lat, lon);
        const c0 = { ...cam.center };
        const { east, north } = basisAt(c0);
        centerOnLatLon(cam, lat, lon + eps);
        const dE = { x: cam.center.x - c0.x, y: cam.center.y - c0.y, z: cam.center.z - c0.z };
        centerOnLatLon(cam, lat + eps, lon);
        const dN = { x: cam.center.x - c0.x, y: cam.center.y - c0.y, z: cam.center.z - c0.z };
        expect(dot(dE, east) / Math.hypot(dE.x, dE.y, dE.z)).toBeCloseTo(1, 6);
        expect(dot(dN, north) / Math.hypot(dN.x, dN.y, dN.z)).toBeCloseTo(1, 6);
      }
    }
  });

  it("heading 90 at any point looks toward positive longitude (east)", () => {
    const cam = createGeospatialCamera({ planetRadius: R });
    setGeospatialOrientation(cam, { radius: 5000 });
    for (const [lat, lon] of [[0, 0], [30, 20], [-60, -150], [70, 100]] as const) {
      centerOnLatLon(cam, lat, lon);
      setGeospatialOrientation(cam, { yaw: Math.PI / 2, pitch: Math.PI / 2 });
      const { east } = basisAt(cam.center);
      expect(dot(lookDir(cam), east)).toBeGreaterThan(0.9999);
    }
  });

  it("heading 0 looks north; zoom and tilt are preserved", () => {
    const cam = createGeospatialCamera({ planetRadius: R });
    setGeospatialOrientation(cam, { yaw: 0.3, pitch: 0.7, radius: 5000 });
    centerOnLatLon(cam, 50, -10);
    expect(cam.yaw).toBeCloseTo(0.3, 9);
    expect(cam.pitch).toBeCloseTo(0.7, 9);
    expect(cam.radius).toBeCloseTo(5000, 6);
    setGeospatialOrientation(cam, { yaw: 0, pitch: Math.PI / 2 });
    const { north } = basisAt(cam.center);
    expect(dot(lookDir(cam), north)).toBeGreaterThan(0.9999);
  });
});
