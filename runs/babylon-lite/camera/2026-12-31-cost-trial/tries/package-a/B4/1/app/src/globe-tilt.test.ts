import { describe, expect, it } from "vitest";
import { createGeospatialCamera } from "@babylonjs/lite";
import { tiltGlobeCamera } from "./globe-tilt";

const R = 6371000;
const EPS = 1e-6;

/** Angle between the camera's actual view direction and straight down at its centre. */
function viewPitch(cam: { position: { x: number; y: number; z: number }; center: { x: number; y: number; z: number } }): number {
    const c = cam.center;
    const p = cam.position;
    const cl = Math.hypot(c.x, c.y, c.z);
    const down = { x: -c.x / cl, y: -c.y / cl, z: -c.z / cl };
    const d = { x: c.x - p.x, y: c.y - p.y, z: c.z - p.z };
    const dl = Math.hypot(d.x, d.y, d.z);
    const cosA = (d.x * down.x + d.y * down.y + d.z * down.z) / dl;
    return Math.acos(Math.max(-1, Math.min(1, cosA)));
}

function angleDiff(a: number, b: number): number {
    const t = 2 * Math.PI;
    let d = (((a - b) % t) + t) % t;
    if (d > Math.PI) d -= t;
    return Math.abs(d);
}

describe("tiltGlobeCamera", () => {
    it("tilts a freshly created camera at its default (fully zoomed out) radius", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        const radius = cam.radius;
        const yaw = cam.yaw;
        const center = { ...cam.center };

        tiltGlobeCamera(cam, 0.6);

        expect(Math.abs(cam.pitch - 0.6)).toBeLessThan(EPS);
        expect(Math.abs(viewPitch(cam) - 0.6)).toBeLessThan(EPS);
        expect(cam.radius).toBe(radius);
        expect(angleDiff(cam.yaw, yaw)).toBeLessThan(EPS);
        expect(Math.hypot(cam.center.x - center.x, cam.center.y - center.y, cam.center.z - center.z)).toBeLessThan(1e-3);
    });

    it("keeps heading and centre for an off-axis camera", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        const lat = (30 * Math.PI) / 180;
        const lon = (-75 * Math.PI) / 180;
        cam.center = { x: R * Math.cos(lat) * Math.cos(lon), y: R * Math.cos(lat) * Math.sin(lon), z: R * Math.sin(lat) };
        cam.radius = 2.5 * R;
        cam.yaw = 1.1;
        const yaw = cam.yaw;
        const radius = cam.radius;
        const center = { ...cam.center };

        tiltGlobeCamera(cam, 0.25);

        expect(Math.abs(viewPitch(cam) - 0.25)).toBeLessThan(EPS);
        expect(cam.radius).toBe(radius);
        expect(angleDiff(cam.yaw, yaw)).toBeLessThan(EPS);
        expect(Math.hypot(cam.center.x - center.x, cam.center.y - center.y, cam.center.z - center.z)).toBeLessThan(1e-3);
    });

    it("holds the tilt when zoomed in and out afterwards", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        tiltGlobeCamera(cam, 1.2);

        for (const r of [10, 100, 1000, R * 0.5, R, 2 * R, 3 * R, 3.9 * R, 4 * R]) {
            cam.radius = r;
            expect(Math.abs(cam.pitch - 1.2)).toBeLessThan(EPS);
            expect(Math.abs(viewPitch(cam) - 1.2)).toBeLessThan(EPS);
        }
    });

    it("works across the accepted pitch range", () => {
        for (const p of [0.1, 0.5, 0.9, 1.2]) {
            const cam = createGeospatialCamera({ planetRadius: R });
            tiltGlobeCamera(cam, p);
            expect(Math.abs(viewPitch(cam) - p)).toBeLessThan(EPS);
        }
    });
});
