import { describe, expect, it } from "vitest";
import { createGeospatialCamera, setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera } from "@babylonjs/lite";
import { tiltGlobeCamera } from "./globe-tilt.ts";

const R = 6_371_000;

function makeCamera(): GeospatialCamera {
    return createGeospatialCamera({ planetRadius: R });
}

/** Angle (radians) between the actual view direction and straight down at the centre. */
function measuredPitch(camera: GeospatialCamera): number {
    const c = camera.center;
    const p = camera.position;
    const d = { x: c.x - p.x, y: c.y - p.y, z: c.z - p.z };
    const dl = Math.hypot(d.x, d.y, d.z);
    const cl = Math.hypot(c.x, c.y, c.z);
    const dot = (d.x * c.x + d.y * c.y + d.z * c.z) / (dl * cl);
    // Looking straight down at the centre means the view direction is -up.
    return Math.acos(Math.min(1, Math.max(-1, -dot)));
}

describe("tiltGlobeCamera", () => {
    it("shows the problem: a plain pitch on a fresh camera is clamped", () => {
        const camera = makeCamera();
        camera.pitch = 0.5;
        expect(camera.pitch).toBeLessThan(0.01);
    });

    it("tilts a fresh, fully zoomed-out camera without changing zoom, heading or centre", () => {
        const camera = makeCamera();
        setGeospatialOrientation(camera, { yaw: 0.7, center: { x: 0, y: R, z: 0 } });
        const before = { yaw: camera.yaw, radius: camera.radius, center: { ...camera.center } };

        tiltGlobeCamera(camera, 0.8);

        expect(camera.pitch).toBeCloseTo(0.8, 9);
        expect(measuredPitch(camera)).toBeCloseTo(0.8, 6);
        expect(camera.radius).toBe(before.radius);
        expect(camera.yaw).toBeCloseTo(before.yaw, 12);
        expect(camera.center).toEqual(before.center);
    });

    it.each([0.1, 0.5, 1.2])("holds pitch %s across later zoom changes", (pitch) => {
        const camera = makeCamera();
        tiltGlobeCamera(camera, pitch);

        for (const radius of [camera.limits.radiusMax, R * 2.5, R * 1.1, R * 0.2, 50, camera.limits.radiusMax]) {
            camera.radius = radius;
            expect(camera.pitch).toBeCloseTo(pitch, 9);
            expect(measuredPitch(camera)).toBeCloseTo(pitch, 6);
        }
    });

    it("works on a camera that is already close to the globe", () => {
        const camera = makeCamera();
        setGeospatialOrientation(camera, { radius: 5000, yaw: -1.1 });
        tiltGlobeCamera(camera, 0.3);
        expect(camera.radius).toBe(5000);
        expect(camera.yaw).toBeCloseTo(-1.1, 12);
        expect(measuredPitch(camera)).toBeCloseTo(0.3, 6);
    });
});
