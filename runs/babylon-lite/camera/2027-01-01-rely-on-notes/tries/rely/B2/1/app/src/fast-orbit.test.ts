import { describe, expect, it } from "vitest";
import { attachControl, createArcRotateCamera } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { attachFastOrbit } from "./fast-orbit";

type Handler = (e: any) => void;

class FakeCanvas {
	readonly registrations: Array<[string, Handler]> = [];
	addEventListener(type: string, handler: Handler): void {
		this.registrations.push([type, handler]);
	}
	removeEventListener(type: string, handler: Handler): void {
		const i = this.registrations.findIndex(([t, h]) => t === type && h === handler);
		if (i >= 0) this.registrations.splice(i, 1);
	}
	setPointerCapture(): void {}
	releasePointerCapture(): void {}
	dispatch(type: string, event: any): void {
		for (const [t, h] of [...this.registrations]) if (t === type) h(event);
	}
}

function makeRig(fast: boolean) {
	const canvas = new FakeCanvas();
	const scene = { _beforeRender: [] as Array<() => void> };
	const camera = createArcRotateCamera(1, 1.2, 10, { x: 0, y: 0, z: 0 });
	const detach = fast
		? attachFastOrbit(camera, canvas as unknown as HTMLCanvasElement, scene as unknown as SceneContext)
		: attachControl(camera, canvas as unknown as HTMLCanvasElement, scene as unknown as SceneContext);
	const frame = () => {
		for (const fn of [...scene._beforeRender]) fn();
	};
	return { camera, canvas, scene, detach, frame };
}

function pointer(type: string, x: number, y: number, extra: Record<string, unknown> = {}) {
	return { clientX: x, clientY: y, button: 0, pointerType: "mouse", pointerId: 1, preventDefault() {}, ...extra };
}

/** Press at (0,0), drag to (dx,dy) in one move, release, then run `frames` frames of glide. */
function dragAndGlide(rig: ReturnType<typeof makeRig>, dx: number, dy: number, frames = 600, pointerType = "mouse") {
	const { canvas, camera, frame } = rig;
	const start = { alpha: camera.alpha, beta: camera.beta };
	canvas.dispatch("pointerdown", pointer("pointerdown", 0, 0, { pointerType }));
	canvas.dispatch("pointermove", pointer("pointermove", dx, dy, { pointerType }));
	frame();
	const afterDrag = { alpha: camera.alpha, beta: camera.beta };
	canvas.dispatch("pointerup", pointer("pointerup", dx, dy, { pointerType }));
	for (let i = 0; i < frames; i++) frame();
	return {
		drag: { dAlpha: afterDrag.alpha - start.alpha, dBeta: afterDrag.beta - start.beta },
		total: { dAlpha: camera.alpha - start.alpha, dBeta: camera.beta - start.beta },
	};
}

describe("attachFastOrbit", () => {
	it("turns horizontally exactly twice as far for the same drag", () => {
		const ref = dragAndGlide(makeRig(false), 40, 0);
		const fast = dragAndGlide(makeRig(true), 40, 0);
		expect(ref.drag.dAlpha).not.toBe(0);
		expect(fast.drag.dAlpha).toBeCloseTo(2 * ref.drag.dAlpha, 12);
		expect(fast.drag.dBeta).toBeCloseTo(0, 12);
	});

	it("turns vertically exactly twice as far for the same drag", () => {
		const ref = dragAndGlide(makeRig(false), 0, 30);
		const fast = dragAndGlide(makeRig(true), 0, 30);
		expect(ref.drag.dBeta).not.toBe(0);
		expect(fast.drag.dBeta).toBeCloseTo(2 * ref.drag.dBeta, 12);
		expect(fast.drag.dAlpha).toBeCloseTo(0, 12);
	});

	it("keeps the glide about twice as long, within the library's 0.001 cutoff", () => {
		// The library zeroes an inertial offset once it falls below 0.001 rad, so the
		// glide cannot be exactly doubled; the tail it drops is at most 0.001 / (1 - 0.9) = 0.01 rad.
		for (const [dx, dy] of [
			[40, 0],
			[0, 30],
			[120, -60],
		]) {
			const ref = dragAndGlide(makeRig(false), dx, dy);
			const fast = dragAndGlide(makeRig(true), dx, dy);
			expect(Math.abs(fast.total.dAlpha - 2 * ref.total.dAlpha)).toBeLessThanOrEqual(0.011);
			expect(Math.abs(fast.total.dBeta - 2 * ref.total.dBeta)).toBeLessThanOrEqual(0.011);
		}
	});

	it("doubles single-finger touch drags too", () => {
		const ref = dragAndGlide(makeRig(false), 40, 0, 600, "touch");
		const fast = dragAndGlide(makeRig(true), 40, 0, 600, "touch");
		expect(fast.drag.dAlpha).toBeCloseTo(2 * ref.drag.dAlpha, 12);
	});

	it("leaves wheel zoom unchanged", () => {
		const zoom = (fast: boolean) => {
			const rig = makeRig(fast);
			rig.canvas.dispatch("wheel", { deltaY: 120, preventDefault() {} });
			const r0 = rig.camera.radius;
			for (let i = 0; i < 600; i++) rig.frame();
			return rig.camera.radius - r0;
		};
		expect(zoom(true)).not.toBe(0);
		expect(zoom(true)).toBe(zoom(false));
	});

	it("leaves panning unchanged", () => {
		const pan = (fast: boolean) => {
			const rig = makeRig(fast);
			const t0 = { x: rig.camera.target.x, z: rig.camera.target.z };
			rig.canvas.dispatch("pointerdown", pointer("pointerdown", 0, 0, { button: 2 }));
			rig.canvas.dispatch("pointermove", pointer("pointermove", 30, 10, { button: 2 }));
			rig.frame();
			rig.canvas.dispatch("pointerup", pointer("pointerup", 30, 10, { button: 2 }));
			for (let i = 0; i < 600; i++) rig.frame();
			return { dx: rig.camera.target.x - t0.x, dz: rig.camera.target.z - t0.z };
		};
		const ref = pan(false);
		const fast = pan(true);
		expect(ref.dx).not.toBe(0);
		expect(fast.dx).toBeCloseTo(ref.dx, 12);
		expect(fast.dz).toBeCloseTo(ref.dz, 12);
	});

	it("restores the original sensitivity and removes every listener and frame hook on detach", () => {
		const rig = makeRig(true);
		expect(rig.camera.angularSensibility).toBe(500);
		expect(rig.canvas.registrations.length).toBeGreaterThan(0);
		expect(rig.scene._beforeRender.length).toBe(1);

		rig.detach();
		expect(rig.camera.angularSensibility).toBe(1000);
		expect(rig.canvas.registrations.length).toBe(0);
		expect(rig.scene._beforeRender.length).toBe(0);

		// Calling it again is harmless and does not restore a stale value.
		rig.detach();
		expect(rig.camera.angularSensibility).toBe(1000);
		expect(rig.canvas.registrations.length).toBe(0);
	});

	it("ignores pointer input after detach", () => {
		const rig = makeRig(true);
		rig.detach();
		const a0 = rig.camera.alpha;
		rig.canvas.dispatch("pointerdown", pointer("pointerdown", 0, 0));
		rig.canvas.dispatch("pointermove", pointer("pointermove", 50, 0));
		rig.canvas.dispatch("pointerup", pointer("pointerup", 50, 0));
		rig.frame();
		expect(rig.camera.alpha).toBe(a0);
	});
});
