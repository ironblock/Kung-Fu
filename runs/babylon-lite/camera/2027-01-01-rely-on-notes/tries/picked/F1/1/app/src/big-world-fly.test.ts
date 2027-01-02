import { describe, expect, it } from "vitest";
import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";
import { attachBigWorldFly } from "./big-world-fly";

type Listener = (event: any) => void;

/** Minimal canvas: records listeners so tests can check they are all removed. */
class FakeCanvas {
	tabIndex = -1;
	private attributes = new Set<string>();
	readonly listeners = new Map<string, Set<Listener>>();

	addEventListener(type: string, fn: Listener): void {
		let set = this.listeners.get(type);
		if (!set) this.listeners.set(type, (set = new Set()));
		set.add(fn);
	}
	removeEventListener(type: string, fn: Listener): void {
		this.listeners.get(type)?.delete(fn);
	}
	hasAttribute(name: string): boolean {
		return this.attributes.has(name);
	}
	setPointerCapture(): void {}
	releasePointerCapture(): void {}
	dispatch(type: string, event: object): void {
		for (const fn of [...(this.listeners.get(type) ?? [])]) fn(event);
	}
	listenerCount(): number {
		let n = 0;
		for (const set of this.listeners.values()) n += set.size;
		return n;
	}
}

interface Rig {
	canvas: FakeCanvas;
	scene: { _beforeRender: Array<(deltaMs: number) => void> };
	camera: FreeCamera;
	stop: () => void;
}

function makeRig(attach: (cam: FreeCamera, canvas: HTMLCanvasElement, scene: SceneContext) => () => void, speed: number): Rig {
	const canvas = new FakeCanvas();
	const scene = { _beforeRender: [] as Array<(deltaMs: number) => void> };
	const camera = createFreeCamera({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 });
	camera.speed = speed;
	const stop = attach(camera, canvas as unknown as HTMLCanvasElement, scene as unknown as SceneContext);
	return { canvas, scene, camera, stop };
}

/** Reference: the library's default controls. Subject: our controls. Same inputs go to both. */
function makePair(speed = 2) {
	const ref = makeRig((cam, c, s) => attachFreeControl(cam, c, s), speed);
	const sub = makeRig((cam, c, s) => attachBigWorldFly(cam, c, s), speed);
	const both = {
		key(type: "keydown" | "keyup", code: string) {
			ref.canvas.dispatch(type, { code });
			sub.canvas.dispatch(type, { code });
		},
		pointer(type: "pointerdown" | "pointermove" | "pointerup", event: { clientX?: number; clientY?: number; button?: number }) {
			const e = { pointerId: 1, button: 0, clientX: 0, clientY: 0, ...event };
			ref.canvas.dispatch(type, e);
			sub.canvas.dispatch(type, e);
		},
		step(deltaMs: number) {
			for (const rig of [ref, sub]) for (const fn of [...rig.scene._beforeRender]) fn(deltaMs);
		},
	};
	return { ref, sub, both };
}

function pos(cam: FreeCamera): [number, number, number] {
	return [cam.position.x, cam.position.y, cam.position.z];
}

/** Internal look state, which the public FreeCamera typings do not declare. */
function look(cam: FreeCamera): { _yaw: number; _pitch: number } {
	return cam as unknown as { _yaw: number; _pitch: number };
}

function closeEnough(actual: number, expected: number): boolean {
	return Math.abs(actual - expected) <= 1e-9 * Math.max(1, Math.abs(expected));
}

/**
 * Hold `codes` for `heldFrames`, release them, then run `tailFrames`. Each frame, the subject's
 * displacement must be exactly MOVE_MULTIPLIER times the reference's displacement.
 */
function expectTwentyTimesMovement(codes: string[], heldFrames: number, tailFrames: number, dts: number[] = [16.67]) {
	const { ref, sub, both } = makePair();
	let refTotal = 0;
	let frame = 0;
	const run = (keysDown: boolean, frames: number) => {
		for (let i = 0; i < frames; i++, frame++) {
			if (keysDown && i === 0) for (const c of codes) both.key("keydown", c);
			if (!keysDown && i === 0) for (const c of codes) both.key("keyup", c);
			const dt = dts[frame % dts.length];
			const r0 = pos(ref.camera);
			const s0 = pos(sub.camera);
			both.step(dt);
			const r1 = pos(ref.camera);
			const s1 = pos(sub.camera);
			for (let axis = 0; axis < 3; axis++) {
				const refDelta = r1[axis] - r0[axis];
				const subDelta = s1[axis] - s0[axis];
				refTotal += Math.abs(refDelta);
				expect(closeEnough(subDelta, 20 * refDelta), `frame ${frame} axis ${axis}: ${subDelta} vs 20*${refDelta}`).toBe(true);
			}
		}
	};
	run(true, heldFrames);
	run(false, tailFrames);
	expect(refTotal).toBeGreaterThan(0);
	ref.stop();
	sub.stop();
}

const MOVEMENT_KEYS = [
	"KeyW",
	"ArrowUp",
	"KeyS",
	"ArrowDown",
	"KeyA",
	"ArrowLeft",
	"KeyD",
	"ArrowRight",
	"Space",
	"PageUp",
	"ShiftLeft",
	"ShiftRight",
	"PageDown",
];

describe("attachBigWorldFly: movement", () => {
	for (const code of MOVEMENT_KEYS) {
		it(`scales ${code} movement by 20 while held and through the release tail`, () => {
			expectTwentyTimesMovement([code], 30, 200);
		});
	}

	it("scales combined keys by 20 per frame", () => {
		expectTwentyTimesMovement(["KeyW", "KeyA", "Space"], 40, 200);
	});

	it("keeps the ratio with varying frame times", () => {
		expectTwentyTimesMovement(["KeyD", "PageDown"], 50, 200, [8, 16, 33, 0, 120, 16]);
	});

	it("keeps the ratio when the camera has been turned before moving", () => {
		const { ref, sub, both } = makePair(5);
		both.pointer("pointerdown", { clientX: 0, clientY: 0 });
		both.pointer("pointermove", { clientX: 300, clientY: -120 });
		both.pointer("pointerup", { clientX: 300, clientY: -120 });
		both.key("keydown", "KeyW");
		for (let i = 0; i < 60; i++) {
			const r0 = pos(ref.camera);
			const s0 = pos(sub.camera);
			both.step(16);
			for (let axis = 0; axis < 3; axis++) {
				const refDelta = pos(ref.camera)[axis] - r0[axis];
				const subDelta = pos(sub.camera)[axis] - s0[axis];
				expect(closeEnough(subDelta, 20 * refDelta)).toBe(true);
			}
		}
		ref.stop();
		sub.stop();
	});
});

describe("attachBigWorldFly: mouse look", () => {
	const drags: Array<{ name: string; moves: Array<[number, number]> }> = [
		{ name: "small drag", moves: [[0, 200]] },
		{ name: "large drag", moves: [[0, 3000]] },
		{ name: "split drag", moves: [[150, 40], [-60, 300], [12, -90]] },
	];

	for (const speed of [2, 1000]) {
		for (const drag of drags) {
			it(`matches the library's look at speed ${speed} for ${drag.name}`, () => {
				const { ref, sub, both } = makePair(speed);
				both.pointer("pointerdown", { clientX: 0, clientY: 0 });
				let x = 0;
				let y = 0;
				for (const [dx, dy] of drag.moves) {
					x += dx;
					y += dy;
					both.pointer("pointermove", { clientX: x, clientY: y });
				}
				both.pointer("pointerup", { clientX: x, clientY: y });
				for (let i = 0; i < 300; i++) {
					both.step(16);
					expect(look(sub.camera)._yaw).toBe(look(ref.camera)._yaw);
					expect(look(sub.camera)._pitch).toBe(look(ref.camera)._pitch);
				}
				expect(sub.camera.target.x).toBe(ref.camera.target.x);
				expect(sub.camera.target.y).toBe(ref.camera.target.y);
				expect(sub.camera.target.z).toBe(ref.camera.target.z);
				ref.stop();
				sub.stop();
			});
		}
	}

	it("still uses the library's look glide cut-off (note 1)", () => {
		// speed 1000, angularSensitivity 2000: 200 px turns 0.1 rad, decays below 1 after one frame, so no glide.
		const short = makeRig((cam, c, s) => attachFreeControl(cam, c, s), 1000);
		short.canvas.dispatch("pointerdown", { pointerId: 1, button: 0, clientX: 0, clientY: 0 });
		short.canvas.dispatch("pointermove", { pointerId: 1, button: 0, clientX: 0, clientY: 200 });
		short.canvas.dispatch("pointerup", { pointerId: 1, button: 0, clientX: 0, clientY: 200 });
		short.scene._beforeRender.forEach((fn) => fn(16));
		const afterOne = look(short.camera)._pitch;
		for (let i = 0; i < 100; i++) short.scene._beforeRender.forEach((fn) => fn(16));
		expect(look(short.camera)._pitch).toBe(afterOne);
		expect(Math.abs(afterOne)).toBeCloseTo(0.1, 9);

		// 3000 px: 1.5 rad, decays above 1 for several frames, so it glides past the first frame.
		const long = makeRig((cam, c, s) => attachFreeControl(cam, c, s), 1000);
		long.canvas.dispatch("pointerdown", { pointerId: 1, button: 0, clientX: 0, clientY: 0 });
		long.canvas.dispatch("pointermove", { pointerId: 1, button: 0, clientX: 0, clientY: 3000 });
		long.canvas.dispatch("pointerup", { pointerId: 1, button: 0, clientX: 0, clientY: 3000 });
		long.scene._beforeRender.forEach((fn) => fn(16));
		const longAfterOne = look(long.camera)._pitch;
		for (let i = 0; i < 100; i++) long.scene._beforeRender.forEach((fn) => fn(16));
		expect(look(long.camera)._pitch).not.toBe(longAfterOne);
	});
});

describe("attachBigWorldFly: cleanup", () => {
	it("removes canvas listeners and the per-frame hook", () => {
		const { sub, both } = makePair();
		both.key("keydown", "KeyW");
		both.step(16);
		expect(sub.scene._beforeRender.length).toBeGreaterThan(0);

		sub.stop();
		expect(sub.canvas.listenerCount()).toBe(0);
		expect(sub.scene._beforeRender.length).toBe(0);

		const before = pos(sub.camera);
		sub.canvas.dispatch("keydown", { code: "KeyW" });
		for (const fn of [...sub.scene._beforeRender]) fn(16);
		expect(pos(sub.camera)).toEqual(before);
	});
});
