import { describe, expect, it } from "vitest";
import { createGeospatialCamera } from "@babylonjs/lite";
import type { GeospatialCamera } from "@babylonjs/lite";
import { tiltGlobeCamera } from "./globe-tilt";

const R = 1000;

/** Angle between the view direction and straight-down at the centre (the library's pitch). */
function measuredPitch(cam: GeospatialCamera): number {
    const c = cam.center;
    const cl = Math.hypot(c.x, c.y, c.z);
    const up = { x: c.x / cl, y: c.y / cl, z: c.z / cl };
    const r = cam.radius;
    const look = {
        x: (c.x - cam.position.x) / r,
        y: (c.y - cam.position.y) / r,
        z: (c.z - cam.position.z) / r,
    };
    const cosPitch = -(look.x * up.x + look.y * up.y + look.z * up.z);
    return Math.acos(Math.max(-1, Math.min(1, cosPitch)));
}

function newCamera(): GeospatialCamera {
    const cam = createGeospatialCamera({ planetRadius: R });
    cam.yaw = 1.0;
    cam.center = { x: 0, y: 0.6 * R, z: 0.8 * R };
    return cam;
}

describe("tiltGlobeCamera", () => {
    it.each([0.1, 0.5, 1.2])("tilts a camera at the default start zoom to %s", (pitch) => {
        const cam = newCamera();
        expect(cam.radius).toBe(4 * R);
        const { yaw, radius } = cam;
        const center = { ...cam.center };

        tiltGlobeCamera(cam, pitch);

        expect(cam.pitch).toBeCloseTo(pitch, 9);
        expect(measuredPitch(cam)).toBeCloseTo(pitch, 6);
        expect(cam.radius).toBe(radius);
        expect(cam.yaw).toBeCloseTo(yaw, 12);
        expect(cam.center).toEqual(center);
    });

    it("keeps the tilt when the camera is later moved nearer and farther", () => {
        const cam = newCamera();
        tiltGlobeCamera(cam, 0.7);

        for (const r of [3 * R, 2 * R, 1.5 * R, 20, 10, 2 * R, 4 * R]) {
            cam.radius = r;
            expect(cam.radius).toBeCloseTo(r, 9);
            expect(cam.pitch).toBeCloseTo(0.7, 9);
            expect(measuredPitch(cam)).toBeCloseTo(0.7, 6);
        }
    });

    it("does nothing to zoom, heading or centre when called on a camera zoomed in", () => {
        const cam = newCamera();
        cam.radius = 1.5 * R;
        const { yaw, radius } = cam;
        const center = { ...cam.center };

        tiltGlobeCamera(cam, 0.3);

        expect(cam.radius).toBeCloseTo(radius, 9);
        expect(cam.yaw).toBeCloseTo(yaw, 12);
        expect(cam.center.x).toBeCloseTo(center.x, 9);
        expect(cam.center.y).toBeCloseTo(center.y, 9);
        expect(cam.center.z).toBeCloseTo(center.z, 9);
        expect(measuredPitch(cam)).toBeCloseTo(0.3, 6);
    });
});
