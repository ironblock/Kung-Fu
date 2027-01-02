import { describe, expect, it } from "vitest";
import { createGeospatialCamera } from "@babylonjs/lite";
import type { GeospatialCamera } from "@babylonjs/lite";
import { tiltGlobeCamera } from "./globe-tilt.ts";

const R = 6371000;

/** Unit direction from the eye to the centre, derived from public state only. */
function viewDir(cam: GeospatialCamera) {
    const dx = cam.center.x - cam.position.x;
    const dy = cam.center.y - cam.position.y;
    const dz = cam.center.z - cam.position.z;
    const len = Math.hypot(dx, dy, dz);
    return { x: dx / len, y: dy / len, z: dz / len, len };
}

/** Angle between the camera's view direction and straight down at its centre. */
function tiltOf(cam: GeospatialCamera): number {
    const c = cam.center;
    const m = Math.hypot(c.x, c.y, c.z);
    const look = viewDir(cam);
    const dot = -(look.x * c.x + look.y * c.y + look.z * c.z) / m;
    return Math.acos(Math.max(-1, Math.min(1, dot)));
}

/** The eye is at the stated radius from the centre (so it really is looking at it). */
function lookesAtCenter(cam: GeospatialCamera): boolean {
    return Math.abs(viewDir(cam).len - cam.radius) < 1e-3 * cam.radius;
}

describe("tiltGlobeCamera", () => {
    it("tilts a fresh camera (starts fully zoomed out) without changing zoom, heading or centre", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        const center = { ...cam.center };
        const radius = cam.radius;
        const yaw = cam.yaw;

        tiltGlobeCamera(cam, 0.6);

        expect(cam.pitch).toBeCloseTo(0.6, 9);
        expect(tiltOf(cam)).toBeCloseTo(0.6, 6);
        expect(lookesAtCenter(cam)).toBe(true);
        expect(cam.radius).toBe(radius);
        expect(cam.yaw).toBeCloseTo(yaw, 12);
        expect(cam.center.x).toBeCloseTo(center.x, 3);
        expect(cam.center.y).toBeCloseTo(center.y, 3);
        expect(cam.center.z).toBeCloseTo(center.z, 3);
    });

    it("keeps the tilt when the app later zooms in and out", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        tiltGlobeCamera(cam, 1.0);

        for (const r of [4 * R, 3 * R, 2 * R, 1.5 * R, 1.2 * R, 100 * R, 10 * R]) {
            cam.radius = r;
            expect(cam.pitch).toBeCloseTo(1.0, 9);
            expect(tiltOf(cam)).toBeCloseTo(1.0, 6);
            expect(lookesAtCenter(cam)).toBe(true);
        }
    });

    it("keeps heading and centre when set away from the default pose", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        cam.radius = 2 * R;
        cam.yaw = 1.1;
        cam.center = { x: 0, y: R, z: 0 };
        const yaw = cam.yaw;
        const radius = cam.radius;
        const center = { ...cam.center };

        tiltGlobeCamera(cam, 0.1);

        expect(cam.pitch).toBeCloseTo(0.1, 9);
        expect(tiltOf(cam)).toBeCloseTo(0.1, 6);
        expect(cam.yaw).toBeCloseTo(yaw, 12);
        expect(cam.radius).toBe(radius);
        expect(cam.center.x).toBeCloseTo(center.x, 3);
        expect(cam.center.y).toBeCloseTo(center.y, 3);
        expect(cam.center.z).toBeCloseTo(center.z, 3);
    });

    it("accepts the upper end of the range", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        tiltGlobeCamera(cam, 1.2);
        expect(tiltOf(cam)).toBeCloseTo(1.2, 6);
        cam.radius = 4 * R;
        expect(tiltOf(cam)).toBeCloseTo(1.2, 6);
    });
});
