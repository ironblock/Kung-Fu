import { describe, expect, it } from "vitest";
import { createGeospatialCamera, setGeospatialOrientation } from "@babylonjs/lite";
import { tiltGlobeCamera } from "./globe-tilt";

const R = 6371000;

function angleFromDown(camera: ReturnType<typeof createGeospatialCamera>): number {
    // Angle between the view direction (position -> centre) and straight down
    // (the negated geocentric up at the centre).
    const c = camera.center;
    const p = camera.position;
    const d = { x: c.x - p.x, y: c.y - p.y, z: c.z - p.z };
    const dl = Math.hypot(d.x, d.y, d.z);
    const cl = Math.hypot(c.x, c.y, c.z);
    const down = { x: -c.x / cl, y: -c.y / cl, z: -c.z / cl };
    const cos = (d.x * down.x + d.y * down.y + d.z * down.z) / dl;
    return Math.acos(Math.min(1, Math.max(-1, cos)));
}

describe("tiltGlobeCamera", () => {
    it("tilts a freshly created, fully zoomed-out camera to the requested pitch", () => {
        const camera = createGeospatialCamera({ planetRadius: R });
        expect(camera.radius).toBeCloseTo(R * 4, 0);
        const before = { radius: camera.radius, yaw: camera.yaw, center: { ...camera.center } };

        tiltGlobeCamera(camera, 0.8);

        expect(angleFromDown(camera)).toBeCloseTo(0.8, 6);
        expect(camera.pitch).toBeCloseTo(0.8, 6);
        expect(camera.radius).toBeCloseTo(before.radius, 6);
        expect(camera.yaw).toBeCloseTo(before.yaw, 9);
        expect(camera.center.x).toBeCloseTo(before.center.x, 3);
        expect(camera.center.y).toBeCloseTo(before.center.y, 3);
        expect(camera.center.z).toBeCloseTo(before.center.z, 3);
    });

    it("keeps the tilt when the camera is later zoomed in or out", () => {
        const camera = createGeospatialCamera({ planetRadius: R });
        tiltGlobeCamera(camera, 1.2);

        for (const r of [R * 4, R * 2.5, R * 1.5, R * 0.5, 50_000, R * 3]) {
            camera.radius = r;
            expect(camera.pitch).toBeCloseTo(1.2, 6);
            expect(angleFromDown(camera)).toBeCloseTo(1.2, 6);
        }
    });

    it("works for a camera that is already zoomed in", () => {
        const camera = createGeospatialCamera({ planetRadius: R });
        setGeospatialOrientation(camera, { radius: R * 1.2, yaw: 1.0 });
        const yaw = camera.yaw;
        tiltGlobeCamera(camera, 0.1);
        expect(angleFromDown(camera)).toBeCloseTo(0.1, 6);
        expect(camera.yaw).toBeCloseTo(yaw, 9);
        expect(camera.radius).toBeCloseTo(R * 1.2, 3);
    });
});
