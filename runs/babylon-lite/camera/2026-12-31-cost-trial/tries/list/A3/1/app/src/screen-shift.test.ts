import { describe, expect, it } from "vitest";
import { createArcRotateCamera } from "@babylonjs/lite";
import { trackScreenShift } from "./screen-shift";

type Vec = { x: number; y: number; z: number };

function fakeCanvas(width: number, height: number, cssWidth = width, cssHeight = height): HTMLCanvasElement {
	return { width, height, clientWidth: cssWidth, clientHeight: cssHeight } as unknown as HTMLCanvasElement;
}

/** Eye position of an ArcRotate camera, from its spherical parameters. */
function eyeOf(alpha: number, beta: number, radius: number, target: Vec): Vec {
	return {
		x: target.x + radius * Math.cos(alpha) * Math.sin(beta),
		y: target.y + radius * Math.cos(beta),
		z: target.z + radius * Math.sin(alpha) * Math.sin(beta),
	};
}

/**
 * Independent reference: left-handed look-at plus vertical-fov pinhole projection.
 * Returns canvas CSS pixels with y down.
 */
function referenceCss(p: Vec, eye: Vec, target: Vec, fov: number, cssWidth: number, cssHeight: number): { x: number; y: number } {
	const sub = (a: Vec, b: Vec): Vec => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
	const cross = (a: Vec, b: Vec): Vec => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
	const dot = (a: Vec, b: Vec) => a.x * b.x + a.y * b.y + a.z * b.z;
	const norm = (a: Vec): Vec => {
		const l = Math.hypot(a.x, a.y, a.z);
		return { x: a.x / l, y: a.y / l, z: a.z / l };
	};
	const fwd = norm(sub(target, eye));
	const right = norm(cross({ x: 0, y: 1, z: 0 }, fwd));
	const up = cross(fwd, right);
	const d = sub(p, eye);
	const xc = dot(d, right), yc = dot(d, up), zc = dot(d, fwd);
	const t = Math.tan(fov / 2);
	const aspect = cssWidth / cssHeight;
	const ndcX = xc / (zc * t * aspect);
	const ndcY = yc / (zc * t);
	return { x: ((ndcX + 1) / 2) * cssWidth, y: ((1 - ndcY) / 2) * cssHeight };
}

describe("trackScreenShift", () => {
	const target = { x: 1, y: 2, z: 3 };

	it("reports zero for the target point, which stays at the canvas centre", () => {
		const cam = createArcRotateCamera(0.4, 1.1, 10, { ...target });
		cam.fov = 0.8;
		const tracker = trackScreenShift(cam, fakeCanvas(800, 600));
		cam.alpha = 2.0;
		cam.beta = 0.6;
		cam.radius = 25;
		expect(tracker.shift({ ...target })).toEqual({ dx: expect.closeTo(0, 9), dy: expect.closeTo(0, 9) });
	});

	it("matches an independent pinhole projection across orbit, zoom and field of view changes", () => {
		const canvas = fakeCanvas(800, 600);
		const cam = createArcRotateCamera(0.3, 1.0, 12, { ...target });
		cam.fov = 0.8;
		const p = { x: 4, y: -1, z: 7 };
		const tracker = trackScreenShift(cam, canvas);

		const before = referenceCss(p, eyeOf(0.3, 1.0, 12, target), target, 0.8, 800, 600);
		cam.alpha = -1.2;
		cam.beta = 0.7;
		cam.radius = 9;
		cam.fov = 0.5;
		const after = referenceCss(p, eyeOf(-1.2, 0.7, 9, target), target, 0.5, 800, 600);

		const shift = tracker.shift(p);
		expect(shift.dx).toBeCloseTo(after.x - before.x, 6);
		expect(shift.dy).toBeCloseTo(after.y - before.y, 6);
	});

	it("uses the sign convention of the picture: a point above the centre moves up when the camera zooms in on it", () => {
		const cam = createArcRotateCamera(0, Math.PI / 2, 10, { ...target });
		cam.fov = 0.8;
		const tracker = trackScreenShift(cam, fakeCanvas(800, 600));
		const p = { x: target.x, y: target.y + 1, z: target.z };
		cam.radius = 5;
		expect(tracker.shift(p).dy).toBeLessThan(0);
	});

	it("re-bases on mark(), so a later shift counts only movement since that mark", () => {
		const cam = createArcRotateCamera(0.2, 1.0, 10, { ...target });
		cam.fov = 0.8;
		const tracker = trackScreenShift(cam, fakeCanvas(800, 600));
		const p = { x: 3, y: 2, z: 5 };
		cam.radius = 6;
		expect(Math.abs(tracker.shift(p).dx)).toBeGreaterThan(1);
		tracker.mark();
		expect(tracker.shift(p).dx).toBeCloseTo(0, 9);
		expect(tracker.shift(p).dy).toBeCloseTo(0, 9);
		cam.alpha = 0.9;
		expect(Math.abs(tracker.shift(p).dx)).toBeGreaterThan(1);
	});

	it("gives CSS pixels when the backing store is larger than the displayed canvas", () => {
		const cam = createArcRotateCamera(0.3, 1.0, 12, { ...target });
		cam.fov = 0.8;
		const p = { x: 4, y: -1, z: 7 };
		const hiDpi = trackScreenShift(cam, fakeCanvas(1600, 1200, 800, 600));
		cam.radius = 9;
		const shift = hiDpi.shift(p);
		const before = referenceCss(p, eyeOf(0.3, 1.0, 12, target), target, 0.8, 800, 600);
		const after = referenceCss(p, eyeOf(0.3, 1.0, 9, target), target, 0.8, 800, 600);
		expect(shift.dx).toBeCloseTo(after.x - before.x, 6);
		expect(shift.dy).toBeCloseTo(after.y - before.y, 6);
	});

	it("gives the same answer under floating origin as without it", () => {
		const plain = createArcRotateCamera(0.3, 1.0, 12, { ...target });
		plain.fov = 0.8;
		const floating = createArcRotateCamera(0.3, 1.0, 12, { ...target });
		floating.fov = 0.8;
		(floating as unknown as { _useFloatingOrigin: boolean })._useFloatingOrigin = true;
		const canvas = fakeCanvas(800, 600);
		const p = { x: 4, y: -1, z: 7 };
		const t1 = trackScreenShift(plain, canvas);
		const t2 = trackScreenShift(floating, canvas);
		plain.radius = 9;
		floating.radius = 9;
		const a = t1.shift(p);
		const b = t2.shift(p);
		expect(b.dx).toBeCloseTo(a.dx, 6);
		expect(b.dy).toBeCloseTo(a.dy, 6);
	});
});
