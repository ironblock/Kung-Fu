import { describe, expect, it } from "vitest";
import { createGeospatialCamera, setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera } from "@babylonjs/lite";
import { tiltGlobeCamera } from "./globe-tilt";

const R = 6371;

/** Angle between the eye's view direction and straight down at the centre, from the geometry alone. */
function viewTilt(cam: GeospatialCamera): number {
    const c = cam.center;
    const cl = Math.hypot(c.x, c.y, c.z);
    const up = { x: c.x / cl, y: c.y / cl, z: c.z / cl };
    const d = { x: c.x - cam.position.x, y: c.y - cam.position.y, z: c.z - cam.position.z };
    const dl = Math.hypot(d.x, d.y, d.z);
    const cos = -(d.x * up.x + d.y * up.y + d.z * up.z) / dl;
    return Math.acos(Math.max(-1, Math.min(1, cos)));
}

describe("tiltGlobeCamera", () => {
    it("tilts a new camera at its fully zoomed-out start without changing zoom, heading or centre", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        setGeospatialOrientation(cam, { yaw: 0.7 });
        const radius = cam.radius;
        const center = { ...cam.center };

        expect(radius).toBeCloseTo(4 * R, 6);
        expect(cam.pitch).toBeCloseTo(0.001, 6); // the default limits force this at 4R

        tiltGlobeCamera(cam, 1.2);

        expect(cam.pitch).toBeCloseTo(1.2, 9);
        expect(viewTilt(cam)).toBeCloseTo(1.2, 6);
        expect(cam.radius).toBe(radius);
        expect(cam.yaw).toBeCloseTo(0.7, 9);
        expect(cam.center).toEqual(center);
    });

    it.each([0.1, 0.5, 1.2])("holds pitch %f across zoom changes", (pitch) => {
        const cam = createGeospatialCamera({ planetRadius: R });
        tiltGlobeCamera(cam, pitch);

        for (const r of [4 * R, 2.5 * R, 2 * R, 1000, 10]) {
            cam.radius = r;
            expect(cam.pitch).toBeCloseTo(pitch, 9);
            expect(viewTilt(cam)).toBeCloseTo(pitch, 6);
        }
    });

    it("does not change the limits beyond pitchDisabledRadiusScale", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        const before = { ...cam.limits };
        tiltGlobeCamera(cam, 0.6);
        expect(cam.limits).toEqual({ ...before, pitchDisabledRadiusScale: null });
    });

    it("throws when the requested pitch cannot be applied", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        cam.limits.pitchMax = 0.5;
        expect(() => tiltGlobeCamera(cam, 1.2)).toThrow(RangeError);
    });
});
