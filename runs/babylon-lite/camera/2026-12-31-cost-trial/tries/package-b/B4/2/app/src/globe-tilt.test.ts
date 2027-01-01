import { describe, expect, it } from "vitest";
import { createGeospatialCamera } from "@babylonjs/lite";
import type { GeospatialCamera } from "@babylonjs/lite";
import { tiltGlobeCamera } from "./globe-tilt.ts";

const PLANET_RADIUS = 6371000;

function makeCamera(): GeospatialCamera {
    const camera = createGeospatialCamera({ planetRadius: PLANET_RADIUS });
    // Put the centre somewhere off the poles and off the prime meridian.
    camera.center = { x: 3000000, y: 4000000, z: 3000000 };
    return camera;
}

/** Angle between the camera's view direction and the straight-down direction at its centre. */
function tiltOf(camera: GeospatialCamera): number {
    const { center, position } = camera;
    const toCenter = {
        x: center.x - position.x,
        y: center.y - position.y,
        z: center.z - position.z,
    };
    const len = Math.hypot(toCenter.x, toCenter.y, toCenter.z);
    const upLen = Math.hypot(center.x, center.y, center.z);
    const down = {
        x: -center.x / upLen,
        y: -center.y / upLen,
        z: -center.z / upLen,
    };
    const cos = (toCenter.x * down.x + toCenter.y * down.y + toCenter.z * down.z) / len;
    return Math.acos(Math.min(1, Math.max(-1, cos)));
}

describe("tiltGlobeCamera", () => {
    it("tilts a new, fully zoomed-out camera without changing zoom, heading or centre", () => {
        const camera = makeCamera();
        expect(camera.radius).toBe(camera.limits.radiusMax);

        const radius = camera.radius;
        const yaw = camera.yaw;
        const center = { ...camera.center };

        tiltGlobeCamera(camera, 0.8);

        expect(camera.pitch).toBeCloseTo(0.8, 10);
        expect(tiltOf(camera)).toBeCloseTo(0.8, 6);
        expect(camera.radius).toBe(radius);
        expect(camera.yaw).toBeCloseTo(yaw, 10);
        expect(camera.center).toEqual(center);
    });

    it.each([0.1, 0.5, 1.2])("holds tilt %s when the camera is moved nearer and farther", (pitch) => {
        const camera = makeCamera();
        tiltGlobeCamera(camera, pitch);

        for (const radius of [camera.limits.radiusMax, PLANET_RADIUS * 3, PLANET_RADIUS * 1.5, PLANET_RADIUS * 0.2, 1000, PLANET_RADIUS * 2.5]) {
            camera.radius = radius;
            expect(camera.pitch).toBeCloseTo(pitch, 10);
            expect(tiltOf(camera)).toBeCloseTo(pitch, 6);
        }
    });

    it("keeps the tilt for a camera that is already zoomed in", () => {
        const camera = makeCamera();
        camera.radius = PLANET_RADIUS * 0.5;
        const radius = camera.radius;

        tiltGlobeCamera(camera, 1.2);

        expect(camera.radius).toBe(radius);
        expect(tiltOf(camera)).toBeCloseTo(1.2, 6);
    });

    it("rejects non-finite pitch values", () => {
        const camera = makeCamera();
        expect(() => tiltGlobeCamera(camera, Number.NaN)).toThrow(RangeError);
    });
});
