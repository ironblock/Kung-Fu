import { describe, expect, it } from "vitest";
import { createGeospatialCamera, setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera } from "@babylonjs/lite";
import { tiltGlobeCamera } from "./globe-tilt.ts";

const R = 6371;

function angleFromDown(cam: GeospatialCamera): number {
    // Angle between the view direction and the straight-down direction at the centre.
    const c = cam.center;
    const cl = Math.hypot(c.x, c.y, c.z);
    const dx = c.x - cam.position.x;
    const dy = c.y - cam.position.y;
    const dz = c.z - cam.position.z;
    const dl = Math.hypot(dx, dy, dz);
    const dot = (dx * -c.x + dy * -c.y + dz * -c.z) / (dl * cl);
    return Math.acos(Math.max(-1, Math.min(1, dot)));
}

describe("tiltGlobeCamera", () => {
    it("tilts a freshly created, fully zoomed-out camera and keeps yaw, radius and centre", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        cam.yaw = 0.7;
        const radius = cam.radius;
        const center = { ...cam.center };
        const yaw = cam.yaw;

        tiltGlobeCamera(cam, 0.6);

        expect(cam.pitch).toBeCloseTo(0.6, 9);
        expect(angleFromDown(cam)).toBeCloseTo(0.6, 6);
        expect(cam.radius).toBe(radius);
        expect(cam.yaw).toBeCloseTo(yaw, 12);
        expect(cam.center.x).toBeCloseTo(center.x, 6);
        expect(cam.center.y).toBeCloseTo(center.y, 6);
        expect(cam.center.z).toBeCloseTo(center.z, 6);
    });

    it("keeps the tilt when the camera is later zoomed in and out", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        tiltGlobeCamera(cam, 1.2);

        for (const r of [3 * R, 2 * R, 1.2 * R, 50 * R, 4 * R]) {
            cam.radius = r;
            expect(cam.pitch).toBeCloseTo(1.2, 9);
            expect(angleFromDown(cam)).toBeCloseTo(1.2, 6);
        }
    });

    it("works across the pitch range the app uses, at a close zoom too", () => {
        for (const p of [0.1, 0.5, 1.2]) {
            const cam = createGeospatialCamera({ planetRadius: R });
            setGeospatialOrientation(cam, { radius: 2 * R });
            tiltGlobeCamera(cam, p);
            expect(angleFromDown(cam)).toBeCloseTo(p, 6);
        }
    });

    it("control: without the fix the default zoomed-out camera cannot hold a tilt", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        setGeospatialOrientation(cam, { pitch: 0.6 });
        expect(cam.pitch).toBeCloseTo(0.001, 9);
    });
});
