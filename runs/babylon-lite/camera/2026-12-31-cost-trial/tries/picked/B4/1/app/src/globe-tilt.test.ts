import { describe, expect, test } from "vitest";
import { createGeospatialCamera } from "@babylonjs/lite";
import { tiltGlobeCamera } from "./globe-tilt";

const R = 1000;

/** Angle between the camera's view direction and straight down at the centre. */
function tiltOf(camera: { position: { x: number; y: number; z: number }; center: { x: number; y: number; z: number } }): number {
    const c = camera.center;
    const p = camera.position;
    const view = { x: c.x - p.x, y: c.y - p.y, z: c.z - p.z };
    const vLen = Math.hypot(view.x, view.y, view.z);
    const cLen = Math.hypot(c.x, c.y, c.z);
    const down = { x: -c.x / cLen, y: -c.y / cLen, z: -c.z / cLen };
    const cos = (view.x * down.x + view.y * down.y + view.z * down.z) / vLen;
    return Math.acos(Math.max(-1, Math.min(1, cos)));
}

describe("tiltGlobeCamera", () => {
    test("tilts a fresh camera at its fully zoomed-out start radius", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        const yaw = cam.yaw;
        const radius = cam.radius;
        const center = { ...cam.center };

        tiltGlobeCamera(cam, 0.6);

        expect(cam.pitch).toBeCloseTo(0.6, 10);
        expect(cam.radius).toBeCloseTo(radius, 10);
        expect(cam.yaw).toBeCloseTo(yaw, 10);
        expect(cam.center.x).toBeCloseTo(center.x, 8);
        expect(cam.center.y).toBeCloseTo(center.y, 8);
        expect(cam.center.z).toBeCloseTo(center.z, 8);
        expect(tiltOf(cam)).toBeCloseTo(0.6, 6);
    });

    test("keeps heading when yaw is not zero", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        cam.yaw = 0.7;
        tiltGlobeCamera(cam, 1.0);
        expect(cam.yaw).toBeCloseTo(0.7, 10);
        expect(cam.pitch).toBeCloseTo(1.0, 10);
        expect(tiltOf(cam)).toBeCloseTo(1.0, 6);
    });

    test("holds the tilt when zoomed in and out afterwards", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        tiltGlobeCamera(cam, 0.3);

        for (const r of [10, 0.5 * R, 1.5 * R, 2 * R, 3 * R, 4 * R]) {
            cam.radius = r;
            expect(cam.pitch).toBeCloseTo(0.3, 10);
            expect(tiltOf(cam)).toBeCloseTo(0.3, 6);
        }
    });

    test("works for the full pitch range at several zooms", () => {
        for (const pitch of [0.1, 0.6, 1.2]) {
            for (const r of [10, 2 * R, 4 * R]) {
                const cam = createGeospatialCamera({ planetRadius: R });
                cam.radius = r;
                tiltGlobeCamera(cam, pitch);
                expect(cam.pitch).toBeCloseTo(pitch, 10);
                expect(cam.radius).toBeCloseTo(r, 10);
                expect(tiltOf(cam)).toBeCloseTo(pitch, 6);
            }
        }
    });
});
