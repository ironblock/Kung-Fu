import { describe, expect, it } from "vitest";
import {
	createArcRotateCamera,
	enableOrthographicCamera,
	getViewMatrix,
	getViewProjectionMatrix,
	projectWorldToScreen,
} from "@babylonjs/lite";
import { trackScreenShift } from "./screen-shift";

// 800x600 CSS pixels, no DPR scaling: aspect 4/3, centre at (400, 300).
function fakeCanvas(): HTMLCanvasElement {
	return { width: 800, height: 600, clientWidth: 800, clientHeight: 600 } as unknown as HTMLCanvasElement;
}

const near = (a: number, b: number, tol = 1e-3) => expect(Math.abs(a - b)).toBeLessThan(tol);

describe("trackScreenShift", () => {
	it("reports zero when nothing changed", () => {
		const cam = createArcRotateCamera(0.3, 1.1, 10, { x: 0, y: 0, z: 0 });
		const t = trackScreenShift(cam, fakeCanvas());
		const s = t.shift({ x: 1, y: 2, z: 0 });
		near(s.dx, 0);
		near(s.dy, 0);
	});

	it("keeps a point on the target at the centre under orbit and zoom", () => {
		const cam = createArcRotateCamera(0.3, 1.1, 10, { x: 0, y: 0, z: 0 });
		const t = trackScreenShift(cam, fakeCanvas());
		cam.alpha = 2.0;
		cam.beta = 0.7;
		cam.radius = 25;
		const s = t.shift({ x: 0, y: 0, z: 0 });
		near(s.dx, 0);
		near(s.dy, 0);
	});

	it("reports the pixel move when fov changes, using the perspective formula", () => {
		// Eye at (0,0,-10) looking down +Z, so the point (1,0,0) sits at depth 10 and right of centre.
		const cam = createArcRotateCamera(-Math.PI / 2, Math.PI / 2, 10, { x: 0, y: 0, z: 0 });
		const t = trackScreenShift(cam, fakeCanvas());
		cam.fov = 0.4;
		const p = { x: 1, y: 0, z: 0 };
		// x_css = 400 + 400 * (1/tan(fov/2)) / (aspect * depth)
		const f = (fov: number) => 400 + (400 * (1 / Math.tan(fov / 2))) / ((4 / 3) * 10);
		const s = t.shift(p);
		near(s.dx, f(0.4) - f(0.8), 1e-2);
		near(s.dy, 0, 1e-2);
		expect(s.dx).toBeGreaterThan(0);
	});

	it("measures from the last mark only", () => {
		const cam = createArcRotateCamera(0.3, 1.1, 10, { x: 0, y: 0, z: 0 });
		const t = trackScreenShift(cam, fakeCanvas());
		cam.fov = 0.4;
		t.mark();
		const s = t.shift({ x: 1, y: 0, z: 0 });
		near(s.dx, 0);
		near(s.dy, 0);
	});

	it("matches the library's own projection difference after a target move", () => {
		const cam = createArcRotateCamera(0.3, 1.1, 10, { x: 0, y: 0, z: 0 });
		const canvas = fakeCanvas();
		const t = trackScreenShift(cam, canvas);
		const point = { x: 2, y: 1, z: 0.5 };
		const project = () => {
			const aspect = 800 / 600;
			const view = getViewMatrix(cam);
			const vp = getViewProjectionMatrix(cam, aspect);
			const r = projectWorldToScreen(point, view, vp, {
				viewport: { x: 0, y: 0, width: 800, height: 600 },
				backingWidth: 800,
				backingHeight: 600,
			});
			return { x: r.cssX, y: r.cssY };
		};
		const before = project();
		cam.target.x += 5;
		cam.target.y -= 3;
		const after = project();
		const s = t.shift(point);
		near(s.dx, after.x - before.x, 1e-3);
		near(s.dy, after.y - before.y, 1e-3);
		expect(Math.hypot(s.dx, s.dy)).toBeGreaterThan(1);
	});

	it("gives the same result under floating origin as without it", () => {
		const a = createArcRotateCamera(-Math.PI / 2, Math.PI / 2, 10, { x: 0, y: 0, z: 0 });
		const b = createArcRotateCamera(-Math.PI / 2, Math.PI / 2, 10, { x: 0, y: 0, z: 0 });
		(b as unknown as { _useFloatingOrigin: boolean })._useFloatingOrigin = true;
		const ta = trackScreenShift(a, fakeCanvas());
		const tb = trackScreenShift(b, fakeCanvas());
		a.fov = 0.4;
		b.fov = 0.4;
		const p = { x: 1, y: 0.5, z: 0 };
		const sa = ta.shift(p);
		const sb = tb.shift(p);
		near(sb.dx, sa.dx, 1e-2);
		near(sb.dy, sa.dy, 1e-2);
	});

	it("uses the orthographic projection when it is enabled", () => {
		const cam = createArcRotateCamera(-Math.PI / 2, Math.PI / 2, 10, { x: 0, y: 0, z: 0 });
		const bounds = enableOrthographicCamera(cam);
		bounds.halfHeight = 1;
		const t = trackScreenShift(cam, fakeCanvas());
		bounds.halfHeight = 2;
		// x_css = 400 + 400 * x / (halfHeight * aspect): 700 at halfHeight 1, 550 at 2.
		const s = t.shift({ x: 1, y: 0, z: 0 });
		near(s.dx, 550 - 700, 1e-2);
	});
});
