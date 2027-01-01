import { describe, expect, it } from "vitest";
import { createGeospatialCamera, setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera } from "@babylonjs/lite";
import { tiltGlobeCamera } from "./globe-tilt";

const PLANET = 6_378_137;

type V = { x: number; y: number; z: number };
const sub = (a: V, b: V): V => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const len = (a: V) => Math.hypot(a.x, a.y, a.z);
const norm = (a: V): V => {
    const l = len(a);
    return { x: a.x / l, y: a.y / l, z: a.z / l };
};
const dot = (a: V, b: V) => a.x * b.x + a.y * b.y + a.z * b.z;

/** Check the camera's actual world matrix: it sits `radius` from the centre, its
 *  forward axis points at the centre, and the angle to the local down is `pitch`. */
function expectLooksAtCentreWithTilt(camera: GeospatialCamera, pitch: number) {
    const w = camera.worldMatrix;
    // The world matrix is Float32 (≈0.5 m resolution at Earth scale), so take the eye from the
    // double-precision `position` and check the matrix's eye and look axis against it.
    const eye = camera.position;
    expect(len(sub({ x: w[12], y: w[13], z: w[14] }, eye))).toBeLessThan(2);
    const forward = norm({ x: w[8], y: w[9], z: w[10] });
    const center = camera.center;
    const toCenter = sub(center, eye);
    expect(len(toCenter) / camera.radius).toBeCloseTo(1, 5);
    expect(dot(forward, norm(toCenter))).toBeCloseTo(1, 5);
    const down = norm({ x: -center.x, y: -center.y, z: -center.z });
    expect(Math.acos(Math.min(1, dot(forward, down)))).toBeCloseTo(pitch, 3);
}

describe("tiltGlobeCamera", () => {
    for (const pitch of [0.1, 0.5, 0.8, 1.2]) {
        it(`tilts a fresh, fully zoomed-out camera to ${pitch}`, () => {
            const camera = createGeospatialCamera({ planetRadius: PLANET });
            const radius = camera.radius;
            const yaw = camera.yaw;
            const center = { ...camera.center };
            expect(radius).toBe(camera.limits.radiusMax);

            tiltGlobeCamera(camera, pitch);

            expect(camera.pitch).toBeCloseTo(pitch, 12);
            expect(camera.radius).toBe(radius);
            expect(camera.yaw).toBe(yaw);
            expect(camera.center).toEqual(center);
            expectLooksAtCentreWithTilt(camera, pitch);
        });
    }

    it("keeps zoom, heading and centre at other zoom levels", () => {
        for (const r of [10, 5_000, PLANET, 2.5 * PLANET, 3.5 * PLANET]) {
            const camera = createGeospatialCamera({ planetRadius: PLANET });
            const centre = { x: 3e6, y: 4e6, z: 2e6 };
            setGeospatialOrientation(camera, { yaw: 1.1, radius: r, center: centre });
            const before = { yaw: camera.yaw, radius: camera.radius, center: { ...camera.center } };

            tiltGlobeCamera(camera, 1.0);

            expect(camera.yaw).toBe(before.yaw);
            expect(camera.radius).toBe(before.radius);
            expect(camera.center).toEqual(before.center);
            expect(camera.pitch).toBeCloseTo(1.0, 12);
            expectLooksAtCentreWithTilt(camera, 1.0);
        }
    });

    it("stays tilted when the camera later zooms in and out", () => {
        const camera = createGeospatialCamera({ planetRadius: PLANET });
        tiltGlobeCamera(camera, 0.9);
        for (const r of [1_000, PLANET, 3 * PLANET, 4 * PLANET, 50]) {
            camera.radius = r;
            expect(camera.radius).toBe(r);
            expect(camera.pitch).toBeCloseTo(0.9, 12);
            expectLooksAtCentreWithTilt(camera, 0.9);
            setGeospatialOrientation(camera, { radius: r * 0.9 });
            expect(camera.pitch).toBeCloseTo(0.9, 12);
        }
    });

    it("re-applies the same pitch after it was clamped", () => {
        const camera = createGeospatialCamera({ planetRadius: PLANET });
        camera.pitch = 0.7; // clamped to pitchMin by the default zoomed-out limit
        tiltGlobeCamera(camera, 0.7);
        expect(camera.pitch).toBeCloseTo(0.7, 12);
        expectLooksAtCentreWithTilt(camera, 0.7);
    });
});
