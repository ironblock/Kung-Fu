import { test, expect } from "vitest";
import { computeLocalBasis, createGeospatialCamera, setGeospatialOrientation } from "@babylonjs/lite";
import { centerOnLatLon } from "./center-on.js";

const R = 6371000;
const DEG = Math.PI / 180;
const norm = (v: any) => Math.hypot(v.x, v.y, v.z);
const dot = (a: any, b: any) => a.x * b.x + a.y * b.y + a.z * b.z;
const sub = (a: any, b: any) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const look = (c: any) => { const d = sub(c.center, c.position); const n = norm(d); return { x: d.x / n, y: d.y / n, z: d.z / n }; };

test("build probe", () => {
  const e = { x: 0, y: 0, z: 0 }, n = { x: 0, y: 0, z: 0 }, u = { x: 0, y: 0, z: 0 };
  computeLocalBasis({ x: R, y: 0, z: 0 }, e, n, u);
  console.log("EAST_AT_DEFAULT", JSON.stringify(e), "NORTH", JSON.stringify(n));
});

test("radius, default point, and pole-free lat/lon", () => {
  const cam = createGeospatialCamera({ planetRadius: R });
  centerOnLatLon(cam, 0, 0);
  expect(cam.center.x).toBeCloseTo(R, 3);
  expect(Math.abs(cam.center.y)).toBeLessThan(1e-3);
  centerOnLatLon(cam, 45, 120);
  expect(norm(cam.center)).toBeCloseTo(R, 3);
  const lat = Math.asin(cam.center.z / R) / DEG;
  expect(lat).toBeCloseTo(45, 6);
});

test("heading 90 looks toward positive longitude; heading 0 toward north", () => {
  const P0 = createGeospatialCamera({ planetRadius: R }).center;
  const east = createGeospatialCamera({ planetRadius: R });
  setGeospatialOrientation(east, { yaw: Math.PI / 2, pitch: 0 });
  const north = createGeospatialCamera({ planetRadius: R });
  setGeospatialOrientation(north, { yaw: 0, pitch: 0 });
  const eastDir = look(east), northDir = look(north);
  for (const [lat, lon] of [[0, 20], [0, -35], [30, 10], [-60, 70]] as const) {
    const cam = createGeospatialCamera({ planetRadius: R });
    centerOnLatLon(cam, lat, lon);
    const P = cam.center;
    // Longitude step at latitude 0 must go in the camera's east direction.
    if (lat === 0) expect(dot(eastDir, sub(P, P0))).toBeGreaterThan(0);
    // Latitude step must go in the camera's north direction.
    if (lon === 0) expect(dot(northDir, sub(P, P0))).toBeGreaterThan(0);
  }
  for (const lon of [20, -35]) {
    const cam = createGeospatialCamera({ planetRadius: R });
    centerOnLatLon(cam, 0, lon);
    expect(dot(eastDir, sub(cam.center, P0))).toBeGreaterThan(0);
  }
  for (const lat of [20, -40]) {
    const cam = createGeospatialCamera({ planetRadius: R });
    centerOnLatLon(cam, lat, 0);
    expect(dot(northDir, sub(cam.center, P0))).toBeGreaterThan(0);
  }
});

test("keeps yaw, pitch and radius", () => {
  const cam = createGeospatialCamera({ planetRadius: R });
  setGeospatialOrientation(cam, { yaw: 0.7, pitch: 0.4, radius: 3e6 });
  centerOnLatLon(cam, -50, 170);
  expect(cam.yaw).toBeCloseTo(0.7, 9);
  expect(cam.pitch).toBeCloseTo(0.4, 9);
  expect(cam.radius).toBeCloseTo(3e6, 3);
});
