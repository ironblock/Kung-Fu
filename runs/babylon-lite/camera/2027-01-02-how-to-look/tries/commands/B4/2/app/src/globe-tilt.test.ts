import { describe, expect, it } from "vitest";
import { createGeospatialCamera, setGeospatialOrientation } from "@babylonjs/lite";
import { tiltGlobeCamera } from "./globe-tilt.ts";

const R = 6371000;

function makeCamera() {
	const cam = createGeospatialCamera({ planetRadius: R });
	setGeospatialOrientation(cam, { yaw: 0.7, center: { x: R, y: 0, z: 0 } });
	return cam;
}

describe("tiltGlobeCamera", () => {
	it("tilts a new camera at its starting (fully zoomed-out) radius without changing zoom, heading or centre", () => {
		const cam = makeCamera();
		const radius = cam.radius;
		const yaw = cam.yaw;
		const center = { ...cam.center };
		expect(cam.pitch).toBeLessThan(0.01); // the library clamps a new camera to almost straight down

		tiltGlobeCamera(cam, 0.6);

		expect(cam.pitch).toBeCloseTo(0.6, 9);
		expect(cam.radius).toBe(radius);
		expect(cam.yaw).toBeCloseTo(yaw, 12);
		expect(cam.center.x).toBeCloseTo(center.x, 3);
		expect(cam.center.y).toBeCloseTo(center.y, 3);
		expect(cam.center.z).toBeCloseTo(center.z, 3);
	});

	it("keeps the tilt when the camera is later moved nearer or farther", () => {
		const cam = makeCamera();
		tiltGlobeCamera(cam, 1.2);
		for (const r of [R * 3, R * 1.5, R * 0.5, 100, R * 2.5, R * 4]) {
			cam.radius = r;
			expect(cam.pitch).toBeCloseTo(1.2, 9);
		}
	});

	it("accepts the full 0.1 to 1.2 range", () => {
		for (const p of [0.1, 0.5, 1.2]) {
			const cam = makeCamera();
			tiltGlobeCamera(cam, p);
			expect(cam.pitch).toBeCloseTo(p, 9);
		}
	});
});
