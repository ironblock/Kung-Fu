import { describe, expect, it } from "vitest";
import { createGeospatialCamera, type GeospatialCamera } from "@babylonjs/lite";
import { tiltGlobeCamera } from "./globe-tilt.ts";

const R = 6371000;

/** Angle between the camera's actual view direction and "straight down at the centre". */
function actualPitch(cam: GeospatialCamera): number {
    const c = cam.center;
    const p = cam.position;
    const d = { x: c.x - p.x, y: c.y - p.y, z: c.z - p.z };
    const len = Math.hypot(d.x, d.y, d.z);
    const up = Math.hypot(c.x, c.y, c.z);
    const cosAngle = -(d.x * c.x + d.y * c.y + d.z * c.z) / (len * up);
    return Math.acos(Math.min(1, Math.max(-1, cosAngle)));
}

describe("tiltGlobeCamera", () => {
    it("tilts a newly created camera at its fully zoomed-out start radius", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        const radius = cam.radius;
        const yaw = cam.yaw;
        const center = { ...cam.center };

        tiltGlobeCamera(cam, 0.6);

        expect(cam.pitch).toBeCloseTo(0.6, 12);
        expect(actualPitch(cam)).toBeCloseTo(0.6, 9);
        expect(cam.radius).toBe(radius);
        expect(cam.yaw).toBeCloseTo(yaw, 12);
        expect(cam.center).toEqual(center);
    });

    it("keeps heading and centre when the camera is off-origin and yawed", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        cam.center = { x: 0, y: R * 0.6, z: R * 0.8 };
        cam.yaw = 1.0;
        cam.radius = R * 1.5;
        const center = { ...cam.center };
        const radius = cam.radius;

        tiltGlobeCamera(cam, 1.2);

        expect(cam.pitch).toBeCloseTo(1.2, 12);
        expect(actualPitch(cam)).toBeCloseTo(1.2, 9);
        expect(cam.yaw).toBeCloseTo(1.0, 12);
        expect(cam.radius).toBe(radius);
        expect(cam.center.x).toBeCloseTo(center.x, 6);
        expect(cam.center.y).toBeCloseTo(center.y, 6);
        expect(cam.center.z).toBeCloseTo(center.z, 6);
    });

    it("keeps the tilt when the app later zooms in and out", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        tiltGlobeCamera(cam, 0.1);

        for (const r of [R * 4, R * 3, R * 2, R, R * 0.5, 50, 10, R * 2.5]) {
            cam.radius = r;
            expect(cam.pitch).toBeCloseTo(0.1, 12);
            expect(actualPitch(cam)).toBeCloseTo(0.1, 9);
        }
    });

    it("accepts the full tilt range from 0.1 to 1.2", () => {
        for (const pitch of [0.1, 0.5, 1.2]) {
            const cam = createGeospatialCamera({ planetRadius: R });
            tiltGlobeCamera(cam, pitch);
            expect(actualPitch(cam)).toBeCloseTo(pitch, 9);
        }
    });

    it("rejects a non-finite pitch", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        expect(() => tiltGlobeCamera(cam, Number.NaN)).toThrow(RangeError);
    });

    it("throws when the pitch is outside the camera's pitch limits", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        expect(() => tiltGlobeCamera(cam, cam.limits.pitchMax + 0.1)).toThrow(RangeError);
    });
});
