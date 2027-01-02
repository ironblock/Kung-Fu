import { describe, expect, it } from "vitest";
import { createGeospatialCamera, type GeospatialCamera, type Vec3 } from "@babylonjs/lite";
import { tiltGlobeCamera } from "./globe-tilt.ts";

const R = 6371000;

function len(v: Vec3): number {
    return Math.hypot(v.x, v.y, v.z);
}

/** Angle between the view direction and straight down at the centre (0 = looking straight down). */
function tiltOf(cam: GeospatialCamera): number {
    const c = cam.center;
    const p = cam.position;
    const view = { x: c.x - p.x, y: c.y - p.y, z: c.z - p.z };
    const vl = len(view);
    const cl = len(c);
    const cosTilt = -(view.x * c.x + view.y * c.y + view.z * c.z) / (vl * cl);
    return Math.acos(Math.min(1, Math.max(-1, cosTilt)));
}

function expectLooksAtCentre(cam: GeospatialCamera, pitch: number): void {
    expect(tiltOf(cam)).toBeCloseTo(pitch, 6);
    const c = cam.center;
    const p = cam.position;
    // The centre must be exactly `radius` away from the camera.
    expect(len({ x: c.x - p.x, y: c.y - p.y, z: c.z - p.z })).toBeCloseTo(cam.radius, 3);
}

describe("tiltGlobeCamera", () => {
    it("tilts a new camera, which starts fully zoomed out, without changing zoom, heading or centre", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        cam.yaw = 1.0;
        cam.center = { x: R * 0.6, y: R * 0.3, z: R * 0.74 };
        const before = { yaw: cam.yaw, radius: cam.radius, center: { ...cam.center } };
        expect(before.radius).toBeCloseTo(4 * R, 3);

        tiltGlobeCamera(cam, 0.5);

        expect(cam.pitch).toBeCloseTo(0.5, 9);
        expect(cam.radius).toBeCloseTo(before.radius, 6);
        expect(cam.yaw).toBeCloseTo(before.yaw, 9);
        expect(cam.center.x).toBeCloseTo(before.center.x, 3);
        expect(cam.center.y).toBeCloseTo(before.center.y, 3);
        expect(cam.center.z).toBeCloseTo(before.center.z, 3);
        expectLooksAtCentre(cam, 0.5);
    });

    it.each([0.1, 0.5, 1.2])("holds pitch %s while zoomed out and after zooming in and out", (pitch) => {
        const cam = createGeospatialCamera({ planetRadius: R });
        tiltGlobeCamera(cam, pitch);
        expectLooksAtCentre(cam, pitch);

        for (const scale of [4, 3.5, 2.5, 2, 1.5, 1, 0.5, 0.01]) {
            cam.radius = scale * R;
            expect(cam.pitch).toBeCloseTo(pitch, 9);
            expectLooksAtCentre(cam, pitch);
        }
        cam.radius = 4 * R;
        expect(cam.pitch).toBeCloseTo(pitch, 9);
        expectLooksAtCentre(cam, pitch);
    });

    it("keeps the tilt when the camera is moved with yaw and centre changes afterwards", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        tiltGlobeCamera(cam, 0.9);
        cam.yaw = 2.0;
        cam.radius = 2 * R;
        cam.center = { x: 0, y: R, z: 0 };
        expect(cam.pitch).toBeCloseTo(0.9, 9);
        expectLooksAtCentre(cam, 0.9);
    });
});
