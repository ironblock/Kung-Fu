import { describe, expect, it } from "vitest";
import { createGeospatialCamera } from "@babylonjs/lite";
import { tiltGlobeCamera } from "./globe-tilt";

const R = 6371000;

/** Angle from straight down at the camera's centre, measured from the eye position. */
function actualPitch(cam: ReturnType<typeof createGeospatialCamera>): number {
    const c = cam.center;
    const mag = Math.hypot(c.x, c.y, c.z);
    const up = { x: c.x / mag, y: c.y / mag, z: c.z / mag };
    const dx = c.x - cam.position.x;
    const dy = c.y - cam.position.y;
    const dz = c.z - cam.position.z;
    const len = Math.hypot(dx, dy, dz);
    const cosPitch = -(dx * up.x + dy * up.y + dz * up.z) / len;
    return Math.acos(Math.max(-1, Math.min(1, cosPitch)));
}

describe("tiltGlobeCamera", () => {
    it("tilts a freshly created, fully zoomed-out camera without changing zoom, heading or centre", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        cam.yaw = 0.7;
        cam.center = { x: R * 0.6, y: R * 0.5, z: R * 0.3 };
        expect(cam.radius).toBe(cam.limits.radiusMax);
        const radius = cam.radius;
        const yaw = cam.yaw;
        const center = { ...cam.center };

        tiltGlobeCamera(cam, 1.2);

        expect(cam.pitch).toBeCloseTo(1.2, 9);
        expect(actualPitch(cam)).toBeCloseTo(1.2, 6);
        expect(cam.radius).toBeCloseTo(radius, 6);
        expect(cam.yaw).toBeCloseTo(yaw, 9);
        expect(cam.center.x).toBeCloseTo(center.x, 3);
        expect(cam.center.y).toBeCloseTo(center.y, 3);
        expect(cam.center.z).toBeCloseTo(center.z, 3);
    });

    it("keeps the tilt when the camera is moved nearer to and farther from the globe", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        tiltGlobeCamera(cam, 0.1);
        for (const r of [cam.limits.radiusMin, 2 * R, 3 * R, cam.limits.radiusMax]) {
            cam.radius = r;
            expect(cam.pitch).toBeCloseTo(0.1, 9);
            expect(actualPitch(cam)).toBeCloseTo(0.1, 6);
        }
    });

    it("works at the lower end of the range when starting zoomed out", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        tiltGlobeCamera(cam, 0.1);
        expect(cam.pitch).toBeCloseTo(0.1, 9);
        expect(actualPitch(cam)).toBeCloseTo(0.1, 6);
    });
});
