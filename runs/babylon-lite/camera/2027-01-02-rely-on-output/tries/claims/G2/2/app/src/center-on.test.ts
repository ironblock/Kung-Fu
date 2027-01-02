import { describe, expect, it } from "vitest";
import { createGeospatialCamera } from "@babylonjs/lite";
import { centerOnLatLon } from "./center-on";

const R = 6371000;

function surfacePoint(latDeg: number, lonDeg: number) {
    // Same mapping as centerOnLatLon, evaluated independently for the tests.
    const lat = (latDeg * Math.PI) / 180;
    const lon = (lonDeg * Math.PI) / 180;
    return {
        x: R * Math.cos(lat) * Math.cos(lon),
        y: -R * Math.cos(lat) * Math.sin(lon),
        z: R * Math.sin(lat),
    };
}

function forward(camera: { position: { x: number; y: number; z: number }; center: { x: number; y: number; z: number } }) {
    return {
        x: camera.center.x - camera.position.x,
        y: camera.center.y - camera.position.y,
        z: camera.center.z - camera.position.z,
    };
}

function dot(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) {
    return a.x * b.x + a.y * b.y + a.z * b.z;
}

function sub(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) {
    return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

describe("centerOnLatLon", () => {
    it("centres on lat 0, lon 0 for a new camera", () => {
        const camera = createGeospatialCamera({ planetRadius: R });
        centerOnLatLon(camera, 0, 0);
        expect(camera.center.x).toBeCloseTo(R, 3);
        expect(camera.center.y).toBeCloseTo(0, 3);
        expect(camera.center.z).toBeCloseTo(0, 3);
    });

    it("keeps radius, yaw and pitch", () => {
        const camera = createGeospatialCamera({ planetRadius: R });
        camera.yaw = 1.0;
        camera.pitch = 0.6;
        camera.radius = R * 0.5;
        const { yaw, pitch, radius } = camera;
        centerOnLatLon(camera, -35, 150);
        expect(camera.yaw).toBeCloseTo(yaw, 9);
        expect(camera.pitch).toBeCloseTo(pitch, 9);
        expect(camera.radius).toBeCloseTo(radius, 6);
    });

    it("puts the centre on the planet surface", () => {
        const camera = createGeospatialCamera({ planetRadius: R });
        for (const [lat, lon] of [[0, 0], [45, -120], [-80, 170], [80, 10]]) {
            centerOnLatLon(camera, lat, lon);
            const c = camera.center;
            expect(Math.hypot(c.x, c.y, c.z)).toBeCloseTo(R, 3);
        }
    });

    it("heading 0 looks toward increasing latitude (north)", () => {
        const camera = createGeospatialCamera({ planetRadius: R });
        camera.pitch = 0.6;
        camera.yaw = 0;
        for (const [lat, lon] of [[0, 0], [30, 40], [-50, -100], [70, 170]]) {
            centerOnLatLon(camera, lat, lon);
            const northStep = sub(surfacePoint(lat + 0.5, lon), surfacePoint(lat, lon));
            expect(dot(forward(camera), northStep)).toBeGreaterThan(0);
        }
    });

    it("heading 90 looks toward increasing longitude (east)", () => {
        const camera = createGeospatialCamera({ planetRadius: R });
        camera.pitch = 0.6;
        camera.yaw = Math.PI / 2;
        for (const [lat, lon] of [[0, 0], [30, 40], [-50, -100], [70, 170], [-80, 10]]) {
            centerOnLatLon(camera, lat, lon);
            const eastStep = sub(surfacePoint(lat, lon + 0.5), surfacePoint(lat, lon));
            expect(dot(forward(camera), eastStep)).toBeGreaterThan(0);
        }
    });
});
