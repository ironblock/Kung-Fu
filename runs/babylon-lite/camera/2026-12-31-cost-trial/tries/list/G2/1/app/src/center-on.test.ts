import { describe, expect, it } from "vitest";
import { createGeospatialCamera, setGeospatialOrientation, type GeospatialCamera, type Vec3 } from "@babylonjs/lite";
import { centerOnLatLon } from "./center-on";

const R = 6_371_000;

function makeCamera(): GeospatialCamera {
    return createGeospatialCamera({ planetRadius: R });
}

function sub(a: Vec3, b: Vec3): Vec3 {
    return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function dot(a: Vec3, b: Vec3): number {
    return a.x * b.x + a.y * b.y + a.z * b.z;
}

function norm(a: Vec3): number {
    return Math.hypot(a.x, a.y, a.z);
}

function unit(a: Vec3): Vec3 {
    const n = norm(a);
    return { x: a.x / n, y: a.y / n, z: a.z / n };
}

/** Point on the planet at (lat, lon) in degrees, computed with a scratch camera. */
function pointAt(latDeg: number, lonDeg: number): Vec3 {
    const scratch = makeCamera();
    centerOnLatLon(scratch, latDeg, lonDeg);
    return { ...scratch.center };
}

/** Unit view direction of the camera (from eye towards centre). */
function viewDir(cam: GeospatialCamera): Vec3 {
    return unit(sub(cam.center, cam.position));
}

describe("centerOnLatLon", () => {
    it("lat 0, lon 0 is the default centre of a new camera", () => {
        const cam = makeCamera();
        const before = { ...cam.center };
        centerOnLatLon(cam, 0, 0);
        expect(cam.center.x).toBeCloseTo(before.x, 3);
        expect(cam.center.y).toBeCloseTo(before.y, 3);
        expect(cam.center.z).toBeCloseTo(before.z, 3);
    });

    it("places the centre on the planet surface", () => {
        const cam = makeCamera();
        for (const [lat, lon] of [
            [0, 0],
            [51.5, -0.12],
            [-33.9, 151.2],
            [80, 170],
            [-80, -179.9],
        ]) {
            centerOnLatLon(cam, lat, lon);
            expect(norm(cam.center)).toBeCloseTo(R, 0);
        }
    });

    it("keeps zoom, heading and tilt", () => {
        const cam = makeCamera();
        setGeospatialOrientation(cam, { yaw: 0.7, pitch: 0.5, radius: 1.5 * R });
        centerOnLatLon(cam, 40, 20);
        expect(cam.yaw).toBeCloseTo(0.7, 9);
        expect(cam.pitch).toBeCloseTo(0.5, 9);
        expect(cam.radius).toBeCloseTo(1.5 * R, 3);
    });

    it("moves the view with the centre (eye is radius away from the new centre)", () => {
        const cam = makeCamera();
        setGeospatialOrientation(cam, { yaw: 0.3, pitch: 0.6, radius: 1.5 * R });
        centerOnLatLon(cam, -20, 75);
        expect(norm(sub(cam.center, cam.position))).toBeCloseTo(1.5 * R, 0);
    });

    it("north is increasing latitude: yaw 0 looks toward higher latitude", () => {
        const eps = 0.01;
        for (const [lat, lon] of [
            [0, 0],
            [45, 30],
            [-60, -120],
            [75, 10],
        ]) {
            const cam = makeCamera();
            setGeospatialOrientation(cam, { yaw: 0, pitch: 1.0, radius: 1.5 * R });
            centerOnLatLon(cam, lat, lon);
            const c = cam.center;
            const northward = unit(sub(pointAt(lat + eps, lon), pointAt(lat, lon)));
            // Horizontal part of the view direction.
            const up = unit(c);
            const d = viewDir(cam);
            const h = unit({ x: d.x - dot(d, up) * up.x, y: d.y - dot(d, up) * up.y, z: d.z - dot(d, up) * up.z });
            expect(dot(h, northward)).toBeGreaterThan(0.999);
        }
    });

    it("east is increasing longitude: heading 90 deg looks toward positive longitude", () => {
        const eps = 0.01;
        for (const [lat, lon] of [
            [0, 0],
            [0, 90],
            [45, 30],
            [-60, -120],
            [70, 10],
        ]) {
            const cam = makeCamera();
            setGeospatialOrientation(cam, { yaw: Math.PI / 2, pitch: 1.0, radius: 1.5 * R });
            centerOnLatLon(cam, lat, lon);
            const c = cam.center;
            const eastward = unit(sub(pointAt(lat, lon + eps), pointAt(lat, lon)));
            const up = unit(c);
            const d = viewDir(cam);
            const h = unit({ x: d.x - dot(d, up) * up.x, y: d.y - dot(d, up) * up.y, z: d.z - dot(d, up) * up.z });
            expect(dot(h, eastward)).toBeGreaterThan(0.999);
        }
    });

    it("a camera at (0, 0) with heading 90 deg looks toward positive longitude", () => {
        const cam = makeCamera();
        setGeospatialOrientation(cam, { yaw: Math.PI / 2, pitch: 1.0, radius: 1.5 * R });
        centerOnLatLon(cam, 0, 0);
        // A point 10 degrees east of the centre lies ahead of the camera.
        const ahead = unit(sub(pointAt(0, 10), cam.position));
        expect(dot(viewDir(cam), ahead)).toBeGreaterThan(0);
        const behind = unit(sub(pointAt(0, -10), cam.position));
        expect(dot(viewDir(cam), behind)).toBeLessThan(dot(viewDir(cam), ahead));
    });
});
