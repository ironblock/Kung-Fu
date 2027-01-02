import { describe, expect, it } from "vitest";
import { createGeospatialCamera, setGeospatialOrientation } from "@babylonjs/lite";
import { centerOnLatLon } from "./center-on.ts";

const R = 6371000;
const DEG = Math.PI / 180;

type V3 = { x: number; y: number; z: number };

const dot = (a: V3, b: V3) => a.x * b.x + a.y * b.y + a.z * b.z;
const sub = (a: V3, b: V3): V3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });

/** Ground point at a latitude and longitude, using the convention in the task notes. */
function groundPoint(latDeg: number, lonDeg: number): V3 {
    const lat = latDeg * DEG;
    const lon = lonDeg * DEG;
    return { x: R * Math.cos(lat) * Math.cos(lon), y: -R * Math.cos(lat) * Math.sin(lon), z: R * Math.sin(lat) };
}

/** Component of `v` perpendicular to the geocentric up direction at `center`. */
function horizontal(v: V3, center: V3): V3 {
    const len = Math.hypot(center.x, center.y, center.z);
    const up = { x: center.x / len, y: center.y / len, z: center.z / len };
    const d = dot(v, up);
    return { x: v.x - d * up.x, y: v.y - d * up.y, z: v.z - d * up.z };
}

/** Unit vector from the camera eye to its centre. */
function lookDirection(cam: { position: V3; center: V3 }): V3 {
    const d = sub(cam.center, cam.position);
    const len = Math.hypot(d.x, d.y, d.z);
    return { x: d.x / len, y: d.y / len, z: d.z / len };
}

describe("centerOnLatLon", () => {
    it("centres a new camera on lat 0 / lon 0 at (R, 0, 0)", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        centerOnLatLon(cam, 0, 0);
        expect(cam.center.x).toBeCloseTo(R, 3);
        expect(cam.center.y).toBeCloseTo(0, 3);
        expect(cam.center.z).toBeCloseTo(0, 3);
    });

    it("places the centre on the sphere at the requested latitude and longitude", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        centerOnLatLon(cam, 35, -120);
        const c = cam.center;
        expect(Math.hypot(c.x, c.y, c.z)).toBeCloseTo(R, 3);
        expect(Math.asin(c.z / R) / DEG).toBeCloseTo(35, 6);
        // longitude is positive to the east, and east is -Y at the default centre
        expect(Math.atan2(-c.y, c.x) / DEG).toBeCloseTo(-120, 6);
    });

    it("keeps yaw, pitch and radius unchanged", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        setGeospatialOrientation(cam, { yaw: 0.7, pitch: 0.4, radius: 3_000_000 });
        const { yaw, pitch, radius } = cam;
        centerOnLatLon(cam, -42, 17);
        expect(cam.yaw).toBeCloseTo(yaw, 12);
        expect(cam.pitch).toBeCloseTo(pitch, 12);
        expect(cam.radius).toBeCloseTo(radius, 6);
    });

    it("heading 90 at lat 0 / lon 0 looks toward places of positive longitude", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        centerOnLatLon(cam, 0, 0);
        // radius below 2R so the pitch is not clamped toward straight down
        setGeospatialOrientation(cam, { yaw: Math.PI / 2, pitch: Math.PI / 4, radius: 1_000_000 });
        const look = horizontal(lookDirection(cam), cam.center);
        const east = horizontal(sub(groundPoint(0, 10), cam.center), cam.center);
        const west = horizontal(sub(groundPoint(0, -10), cam.center), cam.center);
        expect(dot(look, east)).toBeGreaterThan(0);
        expect(dot(look, west)).toBeLessThan(0);
    });

    it("heading 0 looks toward places of positive latitude (north)", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        centerOnLatLon(cam, 30, 20);
        setGeospatialOrientation(cam, { yaw: 0, pitch: Math.PI / 4, radius: 1_000_000 });
        const look = horizontal(lookDirection(cam), cam.center);
        const north = horizontal(sub(groundPoint(35, 20), cam.center), cam.center);
        const south = horizontal(sub(groundPoint(25, 20), cam.center), cam.center);
        expect(dot(look, north)).toBeGreaterThan(0);
        expect(dot(look, south)).toBeLessThan(0);
    });
});
