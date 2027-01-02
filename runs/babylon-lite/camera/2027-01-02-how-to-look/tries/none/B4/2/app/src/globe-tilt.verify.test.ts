import { describe, expect, it } from "vitest";
import { createGeospatialCamera, setGeospatialOrientation } from "@babylonjs/lite";
import { tiltGlobeCamera } from "./globe-tilt";

const R = 6371000;

function upAt(p: { x: number; y: number; z: number }) {
    const l = Math.hypot(p.x, p.y, p.z);
    return { x: p.x / l, y: p.y / l, z: p.z / l };
}

// Angle from "straight down" to the camera's actual view direction, measured at the centre.
function actualPitch(cam: ReturnType<typeof createGeospatialCamera>) {
    const c = cam.center;
    const up = upAt(c);
    const d = cam.position; // forward = centre - position
    let f = { x: c.x - d.x, y: c.y - d.y, z: c.z - d.z };
    const l = Math.hypot(f.x, f.y, f.z);
    f = { x: f.x / l, y: f.y / l, z: f.z / l };
    const cosP = -(f.x * up.x + f.y * up.y + f.z * up.z);
    return Math.acos(Math.max(-1, Math.min(1, cosP)));
}

describe("tiltGlobeCamera", () => {
    it("tilts a fresh (fully zoomed out) camera without changing zoom, heading or centre", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        expect(cam.radius).toBeCloseTo(R * 4, 0);
        const before = { yaw: cam.yaw, radius: cam.radius, center: { ...cam.center } };

        for (const p of [0.1, 0.5, 1.2]) {
            tiltGlobeCamera(cam, p);
            expect(cam.pitch).toBeCloseTo(p, 9);
            expect(actualPitch(cam)).toBeCloseTo(p, 6);
            expect(cam.yaw).toBeCloseTo(before.yaw, 12);
            expect(cam.radius).toBeCloseTo(before.radius, 3);
            expect(cam.center.x).toBeCloseTo(before.center.x, 3);
            expect(cam.center.y).toBeCloseTo(before.center.y, 3);
            expect(cam.center.z).toBeCloseTo(before.center.z, 3);
        }
    });

    it("keeps the tilt when moved nearer and farther", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        tiltGlobeCamera(cam, 0.9);
        for (const r of [10, 50, R * 0.5, R * 2, R * 3, R * 4, R * 1.2, 100]) {
            cam.radius = Math.min(Math.max(r, cam.limits.radiusMin), cam.limits.radiusMax);
            expect(cam.pitch).toBeCloseTo(0.9, 9);
            expect(actualPitch(cam)).toBeCloseTo(0.9, 6);
        }
    });

    it("works for a non-origin, off-axis centre with a heading", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        const c = { x: R * 0.3, y: R * 0.5, z: R * 0.6 };
        const len = Math.hypot(c.x, c.y, c.z);
        const center = { x: (c.x / len) * R, y: (c.y / len) * R, z: (c.z / len) * R };
        setGeospatialOrientation(cam, { yaw: 1.1, pitch: 0.3, radius: R * 0.7, center });
        const before = { yaw: cam.yaw, radius: cam.radius, center: { ...cam.center } };
        tiltGlobeCamera(cam, 0.6);
        expect(cam.pitch).toBeCloseTo(0.6, 9);
        expect(actualPitch(cam)).toBeCloseTo(0.6, 6);
        expect(cam.yaw).toBeCloseTo(before.yaw, 9);
        expect(cam.radius).toBeCloseTo(before.radius, 3);
        expect(cam.center.x).toBeCloseTo(before.center.x, 3);
        expect(cam.center.y).toBeCloseTo(before.center.y, 3);
        expect(cam.center.z).toBeCloseTo(before.center.z, 3);
    });

    it("reaches the pitch when zoomed in near the surface", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        cam.radius = 10;
        tiltGlobeCamera(cam, 1.2);
        expect(cam.pitch).toBeCloseTo(1.2, 9);
        expect(actualPitch(cam)).toBeCloseTo(1.2, 6);
    });
});
