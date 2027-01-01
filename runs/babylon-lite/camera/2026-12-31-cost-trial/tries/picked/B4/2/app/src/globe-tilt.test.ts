import { describe, expect, it } from "vitest";
import { createGeospatialCamera, setGeospatialOrientation } from "@babylonjs/lite";
import { tiltGlobeCamera } from "./globe-tilt.ts";

const R = 1000;

/** Angle between the camera's view direction (position -> centre) and straight down at the centre. */
function lookAngleFromDown(cam: ReturnType<typeof createGeospatialCamera>): number {
    const c = cam.center;
    const p = cam.position;
    const cLen = Math.hypot(c.x, c.y, c.z);
    const down = { x: -c.x / cLen, y: -c.y / cLen, z: -c.z / cLen };
    const d = { x: c.x - p.x, y: c.y - p.y, z: c.z - p.z };
    const dLen = Math.hypot(d.x, d.y, d.z);
    const dot = (d.x * down.x + d.y * down.y + d.z * down.z) / dLen;
    return Math.acos(Math.min(1, Math.max(-1, dot)));
}

describe("tiltGlobeCamera", () => {
    it("tilts a new camera at its starting zoom without changing zoom, heading or centre", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        setGeospatialOrientation(cam, { yaw: 0.7 });
        const radius = cam.radius;
        const yaw = cam.yaw;
        const center = { x: cam.center.x, y: cam.center.y, z: cam.center.z };

        tiltGlobeCamera(cam, 0.6);

        expect(cam.pitch).toBeCloseTo(0.6, 10);
        expect(lookAngleFromDown(cam)).toBeCloseTo(0.6, 6);
        expect(cam.radius).toBe(radius);
        expect(cam.yaw).toBeCloseTo(yaw, 12);
        expect(cam.center.x).toBeCloseTo(center.x, 9);
        expect(cam.center.y).toBeCloseTo(center.y, 9);
        expect(cam.center.z).toBeCloseTo(center.z, 9);
    });

    it("keeps the tilt when the camera is moved nearer and farther", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        tiltGlobeCamera(cam, 1.2);

        for (const r of [4 * R, 3 * R, 2 * R, 1.5 * R, R, 3 * R]) {
            cam.radius = r;
            expect(cam.pitch).toBeCloseTo(1.2, 10);
            expect(lookAngleFromDown(cam)).toBeCloseTo(1.2, 6);
        }
    });

    it("works for a range of pitches at a distant zoom", () => {
        for (const p of [0.1, 0.5, 0.9, 1.2]) {
            const cam = createGeospatialCamera({ planetRadius: R });
            tiltGlobeCamera(cam, p);
            expect(lookAngleFromDown(cam)).toBeCloseTo(p, 6);
        }
    });

    it("rejects out-of-range pitch values", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        expect(() => tiltGlobeCamera(cam, -0.1)).toThrow(RangeError);
        expect(() => tiltGlobeCamera(cam, Math.PI / 2)).toThrow(RangeError);
        expect(() => tiltGlobeCamera(cam, Number.NaN)).toThrow(RangeError);
    });
});
