import { describe, expect, it } from "vitest";
import { createGeospatialCamera, setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera } from "@babylonjs/lite";
import { tiltGlobeCamera } from "./globe-tilt";

const R = 6371000;

function angleBetween(a: number[], b: number[]): number {
    const dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const la = Math.hypot(a[0], a[1], a[2]);
    const lb = Math.hypot(b[0], b[1], b[2]);
    return Math.acos(Math.min(1, Math.max(-1, dot / (la * lb))));
}

// Angle between the actual view direction and "straight down at the centre".
function actualPitch(cam: GeospatialCamera): number {
    const c = cam.center;
    const p = cam.position;
    const view = [c[0] - p[0], c[1] - p[1], c[2] - p[2]];
    const down = [-c[0], -c[1], -c[2]];
    return angleBetween(view, down);
}

describe("tiltGlobeCamera", () => {
    it("tilts a freshly created (fully zoomed out) camera without changing zoom, heading or centre", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        setGeospatialOrientation(cam, { yaw: 0.7, center: [R * 0.6, R * 0.3, R * 0.74] as any });
        const radius = cam.radius;
        const yaw = cam.yaw;
        const center = [...cam.center];

        tiltGlobeCamera(cam, 0.8);

        expect(cam.pitch).toBeCloseTo(0.8, 9);
        expect(actualPitch(cam)).toBeCloseTo(0.8, 6);
        expect(cam.radius).toBeCloseTo(radius, 6);
        expect(cam.yaw).toBeCloseTo(yaw, 9);
        expect(cam.center).toEqual(center);
    });

    it("keeps the tilt when the camera is later zoomed in and out", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        tiltGlobeCamera(cam, 1.2);
        for (const r of [4 * R, 3 * R, 2 * R, 1.5 * R, 1.1 * R, 0.5 * R, 2 * R, 4 * R]) {
            setGeospatialOrientation(cam, { radius: r });
            expect(cam.pitch).toBeCloseTo(1.2, 9);
            expect(actualPitch(cam)).toBeCloseTo(1.2, 6);
        }
    });

    it("works at the low end of the range and for a camera already zoomed in", () => {
        const cam = createGeospatialCamera({ planetRadius: R });
        setGeospatialOrientation(cam, { radius: 1.5 * R });
        tiltGlobeCamera(cam, 0.1);
        expect(cam.radius).toBeCloseTo(1.5 * R, 6);
        expect(actualPitch(cam)).toBeCloseTo(0.1, 6);
    });
});
