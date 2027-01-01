import { describe, expect, it } from "vitest";
import { createGeospatialCamera, setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera } from "@babylonjs/lite";
import { tiltGlobeCamera } from "./globe-tilt";

const R = 6_378_137;

/** Real tilt from the camera's position: angle between "down" at the centre and the view direction. */
function actualPitch(cam: GeospatialCamera): number {
    const c = cam.center;
    const d = { x: c.x - cam.position.x, y: c.y - cam.position.y, z: c.z - cam.position.z };
    const dl = Math.hypot(d.x, d.y, d.z);
    const cl = Math.hypot(c.x, c.y, c.z);
    const cos = -(d.x * c.x + d.y * c.y + d.z * c.z) / (dl * cl);
    return Math.acos(Math.min(1, Math.max(-1, cos)));
}

function distance(cam: GeospatialCamera): number {
    const c = cam.center;
    const p = cam.position;
    return Math.hypot(c.x - p.x, c.y - p.y, c.z - p.z);
}

describe("tiltGlobeCamera", () => {
    for (const pitch of [0.1, 0.5, 0.8, 1.2]) {
        it(`tilts a fresh (fully zoomed-out) camera to ${pitch}`, () => {
            const cam = createGeospatialCamera({ planetRadius: R });
            const radius = cam.radius;
            const yaw = cam.yaw;
            const center = { ...cam.center };
            expect(radius).toBe(4 * R);
            tiltGlobeCamera(cam, pitch);
            expect(cam.pitch).toBeCloseTo(pitch, 9);
            expect(actualPitch(cam)).toBeCloseTo(pitch, 6);
            expect(cam.radius).toBe(radius);
            expect(distance(cam) / radius).toBeCloseTo(1, 9);
            expect(cam.yaw).toBe(yaw);
            expect(cam.center).toEqual(center);
        });
    }

    it("keeps zoom, heading and centre at other zooms, and keeps the tilt on later zoom", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        const center = { x: R * 0.6, y: R * 0.5, z: R * Math.sqrt(1 - 0.61) };
        setGeospatialOrientation(cam, { yaw: 1.3, radius: 3 * R, center });
        const before = { yaw: cam.yaw, radius: cam.radius, center: { ...cam.center } };

        tiltGlobeCamera(cam, 0.9);
        expect(actualPitch(cam)).toBeCloseTo(0.9, 6);
        expect(cam.yaw).toBe(before.yaw);
        expect(cam.radius).toBe(before.radius);
        expect(cam.center).toEqual(before.center);

        for (const r of [1000, R, 2.5 * R, 3.5 * R, 4 * R]) {
            cam.radius = r;
            expect(cam.radius).toBe(r);
            expect(cam.pitch).toBeCloseTo(0.9, 9);
            expect(actualPitch(cam)).toBeCloseTo(0.9, 6);
        }
        setGeospatialOrientation(cam, { radius: 1.5 * R });
        expect(actualPitch(cam)).toBeCloseTo(0.9, 6);
    });

    it("works when the same pitch is applied twice", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        tiltGlobeCamera(cam, 0.7);
        tiltGlobeCamera(cam, 0.7);
        expect(actualPitch(cam)).toBeCloseTo(0.7, 6);
    });
});
