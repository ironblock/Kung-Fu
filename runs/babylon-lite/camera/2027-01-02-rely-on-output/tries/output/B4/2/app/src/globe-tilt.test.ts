import { describe, expect, it } from "vitest";
import { createGeospatialCamera, type GeospatialCamera } from "@babylonjs/lite";
import { tiltGlobeCamera } from "./globe-tilt";

const R = 1000;

function makeCamera(): GeospatialCamera {
	return createGeospatialCamera({ planetRadius: R });
}

/** Angle in radians between the view direction and straight down at the centre. */
function actualTilt(cam: GeospatialCamera): number {
	const c = cam.center;
	const cl = Math.hypot(c.x, c.y, c.z);
	const down = { x: -c.x / cl, y: -c.y / cl, z: -c.z / cl };
	const dx = cam.center.x - cam.position.x;
	const dy = cam.center.y - cam.position.y;
	const dz = cam.center.z - cam.position.z;
	const dl = Math.hypot(dx, dy, dz);
	const dot = (dx * down.x + dy * down.y + dz * down.z) / dl;
	return Math.acos(Math.max(-1, Math.min(1, dot)));
}

describe("tiltGlobeCamera", () => {
	it("tilts a newly created, fully zoomed-out camera without changing zoom, heading or centre", () => {
		const cam = makeCamera();
		const before = { yaw: cam.yaw, radius: cam.radius, center: { ...cam.center } };

		tiltGlobeCamera(cam, 0.5);

		expect(cam.pitch).toBeCloseTo(0.5, 9);
		expect(actualTilt(cam)).toBeCloseTo(0.5, 6);
		expect(cam.radius).toBe(before.radius);
		expect(cam.yaw).toBeCloseTo(before.yaw, 9);
		expect(cam.center).toEqual(before.center);
	});

	it("keeps the tilt when the camera is zoomed in and out afterwards", () => {
		const cam = makeCamera();
		tiltGlobeCamera(cam, 1.0);

		for (const r of [R * 3, R * 2.5, R * 1.5, R * 0.5, 50, 10, R * 2, R * 4]) {
			cam.radius = r;
			expect(cam.pitch).toBeCloseTo(1.0, 9);
			expect(actualTilt(cam)).toBeCloseTo(1.0, 6);
		}
	});

	it("keeps a non-zero heading and an off-origin centre unchanged", () => {
		const cam = makeCamera();
		cam.center = { x: 0, y: R, z: 0 };
		cam.yaw = 1.2;
		cam.radius = R * 1.5;
		const before = { yaw: cam.yaw, radius: cam.radius, center: { ...cam.center } };

		tiltGlobeCamera(cam, 0.3);

		expect(cam.yaw).toBeCloseTo(before.yaw, 9);
		expect(cam.radius).toBeCloseTo(before.radius, 9);
		expect(cam.center.x).toBeCloseTo(before.center.x, 9);
		expect(cam.center.y).toBeCloseTo(before.center.y, 9);
		expect(cam.center.z).toBeCloseTo(before.center.z, 9);
		expect(actualTilt(cam)).toBeCloseTo(0.3, 6);
	});
});
