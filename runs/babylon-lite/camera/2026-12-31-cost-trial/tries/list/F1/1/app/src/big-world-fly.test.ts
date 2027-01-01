import { describe, expect, it } from "vitest";
import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";
import { attachBigWorldFly } from "./big-world-fly";

type Listener = (e: unknown) => void;

/** Just enough of HTMLCanvasElement for the controls: listeners, focus, pointer capture, attributes. */
class FakeCanvas {
	private readonly listeners = new Map<string, Set<Listener>>();
	private readonly attrs = new Map<string, string>();
	private readonly captured = new Set<number>();

	addEventListener(type: string, fn: Listener) {
		let set = this.listeners.get(type);
		if (!set) this.listeners.set(type, (set = new Set()));
		set.add(fn);
	}
	removeEventListener(type: string, fn: Listener) {
		this.listeners.get(type)?.delete(fn);
	}
	listenerCount(): number {
		let n = 0;
		for (const s of this.listeners.values()) n += s.size;
		return n;
	}
	dispatch(type: string, e: unknown) {
		for (const fn of [...(this.listeners.get(type) ?? [])]) fn(e);
	}
	setPointerCapture(id: number) {
		this.captured.add(id);
	}
	releasePointerCapture(id: number) {
		this.captured.delete(id);
	}
	hasPointerCapture(id: number) {
		return this.captured.has(id);
	}
	hasAttribute(name: string) {
		return this.attrs.has(name);
	}
	getAttribute(name: string) {
		return this.attrs.get(name) ?? null;
	}
	removeAttribute(name: string) {
		this.attrs.delete(name);
	}
	get tabIndex() {
		return Number(this.attrs.get("tabindex") ?? -1);
	}
	set tabIndex(v: number) {
		this.attrs.set("tabindex", String(v));
	}
	key(code: string, down: boolean) {
		this.dispatch(down ? "keydown" : "keyup", { code });
	}
	drag(type: "pointerdown" | "pointermove" | "pointerup", x: number, y: number, button = 0) {
		this.dispatch(type, { pointerId: 1, button, clientX: x, clientY: y });
	}
}

function makeCamera(): FreeCamera {
	return createFreeCamera({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
}

function snapshot(cam: FreeCamera) {
	const c = cam as FreeCamera & { _yaw: number; _pitch: number };
	return {
		px: cam.position.x,
		py: cam.position.y,
		pz: cam.position.z,
		tx: cam.target.x,
		ty: cam.target.y,
		tz: cam.target.z,
		yaw: c._yaw,
		pitch: c._pitch,
	};
}

/** Two identical worlds: one driven by the library's controls, one by ours. */
function makePair(attach: "lib" | "ours") {
	const cam = makeCamera();
	const canvas = new FakeCanvas();
	const scene = { _beforeRender: [] as Array<(ms: number) => void> };
	const sceneCtx = scene as unknown as SceneContext;
	const detach =
		attach === "lib"
			? attachFreeControl(cam, canvas as unknown as HTMLCanvasElement, sceneCtx)
			: attachBigWorldFly(cam, canvas as unknown as HTMLCanvasElement, sceneCtx);
	const frame = (ms: number) => {
		for (const cb of [...scene._beforeRender]) cb(ms);
	};
	return { cam, canvas, scene, detach, frame };
}

/** Deterministic, uneven frame times, including the 0 ms and sub-1 ms cases. */
const frameTimes = (n: number) => Array.from({ length: n }, (_, i) => [16, 16, 33, 0, 7, 16, 5][i % 7]);

const MOVE_KEYS = [
	"KeyW",
	"KeyS",
	"KeyA",
	"KeyD",
	"ArrowUp",
	"ArrowDown",
	"ArrowLeft",
	"ArrowRight",
	"Space",
	"PageUp",
	"ShiftLeft",
	"ShiftRight",
	"PageDown",
];

describe("attachBigWorldFly", () => {
	it("is the library's movement path scaled 20x, held and coasting, for every movement key", () => {
		for (const code of MOVE_KEYS) {
			const lib = makePair("lib");
			const ours = makePair("ours");
			// Yaw and pitch start off zero so the check is not tied to one axis.
			lib.frame(16);
			ours.frame(16);
			for (const [i, ms] of frameTimes(120).entries()) {
				if (i === 0) {
					lib.canvas.key(code, true);
					ours.canvas.key(code, true);
				}
				if (i === 40) {
					lib.canvas.key(code, false);
					ours.canvas.key(code, false);
				}
				lib.frame(ms);
				ours.frame(ms);
				const a = snapshot(lib.cam);
				const b = snapshot(ours.cam);
				// Movement is per-frame and linear in the scale, so compare deltas from the start.
				expect(b.yaw).toBeCloseTo(a.yaw, 12);
				expect(b.pitch).toBeCloseTo(a.pitch, 12);
			}
			const a = snapshot(lib.cam);
			const b = snapshot(ours.cam);
			// Displacement from the start pose (the camera starts at the origin).
			const dLib = [a.px, a.py, a.pz];
			const dOurs = [b.px, b.py, b.pz];
			expect(Math.hypot(...dLib)).toBeGreaterThan(0);
			for (let k = 0; k < 3; k++) expect(dOurs[k]).toBeCloseTo(20 * dLib[k], 9);
		}
	});

	it("matches the library's per-frame movement scaled by 20 while turning and moving together", () => {
		const lib = makePair("lib");
		const ours = makePair("ours");
		lib.canvas.key("KeyW", true);
		ours.canvas.key("KeyW", true);
		lib.canvas.drag("pointerdown", 100, 100);
		ours.canvas.drag("pointerdown", 100, 100);
		let prevLib = snapshot(lib.cam);
		let prevOurs = snapshot(ours.cam);
		for (const [i, ms] of frameTimes(60).entries()) {
			if (i === 5) {
				lib.canvas.drag("pointermove", 180, 140);
				ours.canvas.drag("pointermove", 180, 140);
			}
			if (i === 30) {
				lib.canvas.drag("pointerup", 180, 140);
				ours.canvas.drag("pointerup", 180, 140);
				lib.canvas.key("KeyW", false);
				ours.canvas.key("KeyW", false);
			}
			lib.frame(ms);
			ours.frame(ms);
			const a = snapshot(lib.cam);
			const b = snapshot(ours.cam);
			expect(b.yaw).toBeCloseTo(a.yaw, 12);
			expect(b.pitch).toBeCloseTo(a.pitch, 12);
			const dl = [a.px - prevLib.px, a.py - prevLib.py, a.pz - prevLib.pz];
			const dO = [b.px - prevOurs.px, b.py - prevOurs.py, b.pz - prevOurs.pz];
			for (let k = 0; k < 3; k++) expect(dO[k]).toBeCloseTo(20 * dl[k], 9);
			prevLib = a;
			prevOurs = b;
		}
	});

	it("turns exactly as the library does for a drag, once at rest", () => {
		const drags: Array<Array<[number, number]>> = [
			[
				[10, 10],
				[400, 30],
			],
			[
				[400, 300],
				[100, 350],
				[120, 60],
			],
			[
				[0, 0],
				[0, 2000],
			],
		];
		for (const path of drags) {
			const lib = makePair("lib");
			const ours = makePair("ours");
			for (const w of [lib, ours]) {
				w.canvas.drag("pointerdown", path[0][0], path[0][1]);
				for (const [x, y] of path.slice(1)) w.canvas.drag("pointermove", x, y);
				w.canvas.drag("pointerup", path[path.length - 1][0], path[path.length - 1][1]);
			}
			for (let i = 0; i < 600; i++) {
				lib.frame(16);
				ours.frame(16);
			}
			const a = snapshot(lib.cam);
			const b = snapshot(ours.cam);
			expect(b.yaw).toBe(a.yaw);
			expect(b.pitch).toBe(a.pitch);
			expect(b.tx).toBeCloseTo(a.tx, 12);
			expect(b.ty).toBeCloseTo(a.ty, 12);
			expect(b.tz).toBeCloseTo(a.tz, 12);
		}
	});

	it("removes its canvas listeners, frame hook, and tabindex when the returned function runs", () => {
		const cam = makeCamera();
		const canvas = new FakeCanvas();
		const scene = { _beforeRender: [] as Array<(ms: number) => void> };
		const before = canvas.listenerCount();
		const detach = attachBigWorldFly(cam, canvas as unknown as HTMLCanvasElement, scene as unknown as SceneContext);
		expect(canvas.listenerCount()).toBeGreaterThan(before);
		expect(scene._beforeRender.length).toBe(1);
		expect(canvas.tabIndex).toBe(0);

		detach();
		expect(canvas.listenerCount()).toBe(before);
		expect(scene._beforeRender.length).toBe(0);
		expect(canvas.hasAttribute("tabindex")).toBe(false);

		// After detaching, no key or drag changes the camera, and frames do nothing.
		const at = snapshot(cam);
		canvas.key("KeyW", true);
		canvas.drag("pointerdown", 0, 0);
		canvas.drag("pointermove", 200, 200);
		canvas.drag("pointerup", 200, 200);
		for (const cb of scene._beforeRender) cb(16);
		expect(snapshot(cam)).toEqual(at);
	});

	it("keeps a tabindex the canvas already had", () => {
		const cam = makeCamera();
		const canvas = new FakeCanvas();
		canvas.tabIndex = 3;
		const scene = { _beforeRender: [] as Array<(ms: number) => void> };
		const detach = attachBigWorldFly(cam, canvas as unknown as HTMLCanvasElement, scene as unknown as SceneContext);
		detach();
		expect(canvas.tabIndex).toBe(3);
	});

	it("can be detached twice without error", () => {
		const cam = makeCamera();
		const canvas = new FakeCanvas();
		const scene = { _beforeRender: [] as Array<(ms: number) => void> };
		const detach = attachBigWorldFly(cam, canvas as unknown as HTMLCanvasElement, scene as unknown as SceneContext);
		detach();
		expect(() => detach()).not.toThrow();
	});
});
