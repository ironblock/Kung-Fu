import { describe, expect, it } from "vitest";
import { createArcRotateCamera } from "@babylonjs/lite";
import type { SceneContext } from "@babylonjs/lite";
import { spinAround } from "./turntable";

const TwoPi = Math.PI * 2;

/** Minimal stand-in for a scene: only the render-loop list that the glide registers on. */
function makeScene(): { scene: SceneContext; frame: (deltaMs?: number) => void; pending: () => number } {
	const list: Array<(deltaMs: number) => void> = [];
	const scene = { _beforeRender: list } as unknown as SceneContext;
	const frame = (deltaMs = 1000 / 60) => {
		for (const cb of [...list]) cb(deltaMs);
	};
	const pending = () => list.filter((cb) => cb.name !== "RetiredDriver").length;
	return { scene, frame, pending };
}

/** Run frames until the promise settles, recording alpha after each frame. */
async function runToCompletion(turns: number, alpha0 = 0.3, deltaMs = 1000 / 60) {
	const camera = createArcRotateCamera(alpha0, 1.1, 7, { x: 1, y: 2, z: 3 });
	const { scene, frame } = makeScene();
	const start = { alpha: camera.alpha, beta: camera.beta, radius: camera.radius, target: { ...camera.target } };
	let done = false;
	const promise = spinAround(camera, scene, turns).then(() => {
		done = true;
	});
	const alphas: number[] = [camera.alpha];
	for (let i = 0; i < 100000 && !done; i++) {
		frame(deltaMs);
		alphas.push(camera.alpha);
		await Promise.resolve(); // let the resolution callback run
	}
	await promise;
	return { camera, start, alphas };
}

describe("spinAround", () => {
	it.each([0.75, 1, 2])("sweeps exactly %s turn(s) forward and resolves at start + 2π·turns", async (turns) => {
		const { camera, start, alphas } = await runToCompletion(turns);
		expect(camera.alpha).toBe(start.alpha + TwoPi * turns);
		for (let i = 1; i < alphas.length; i++) {
			expect(alphas[i]).toBeGreaterThanOrEqual(alphas[i - 1]);
		}
	});

	it("keeps beta, radius and target unchanged", async () => {
		const { camera, start } = await runToCompletion(1.5);
		expect(camera.beta).toBe(start.beta);
		expect(camera.radius).toBe(start.radius);
		expect(camera.target).toEqual(start.target);
	});

	it("never jumps: every per-frame alpha step is bounded by the easing, not a teleport", async () => {
		const { alphas } = await runToCompletion(2);
		const steps = alphas.slice(1).map((a, i) => a - alphas[i]);
		// The first frame is the largest: 1 - 2^(-dt/0.1) of the full distance at 60 fps.
		const firstFrameLimit = (1 - Math.pow(2, -(1000 / 60 / 1000) / 0.1)) * TwoPi * 2 + 1e-9;
		expect(Math.max(...steps)).toBeLessThanOrEqual(firstFrameLimit);
		// The last frame is a snap of less than the arrival epsilon, not a visible jump.
		expect(Math.abs(steps[steps.length - 1])).toBeLessThan(1e-3);
	});

	it("resolves immediately for zero turns", async () => {
		const camera = createArcRotateCamera(0.3, 1.1, 7, { x: 0, y: 0, z: 0 });
		const { scene, pending } = makeScene();
		await spinAround(camera, scene, 0);
		expect(camera.alpha).toBe(0.3);
		expect(pending()).toBe(0);
	});

	it("rejects negative or non-finite turn counts", async () => {
		const camera = createArcRotateCamera(0, 1.1, 7, { x: 0, y: 0, z: 0 });
		const { scene } = makeScene();
		await expect(spinAround(camera, scene, -1)).rejects.toThrow(RangeError);
		await expect(spinAround(camera, scene, Number.NaN)).rejects.toThrow(RangeError);
	});

	it("rejects when the target alpha lies outside the camera's alpha limits", async () => {
		const camera = createArcRotateCamera(0, 1.1, 7, { x: 0, y: 0, z: 0 });
		camera.upperAlphaLimit = 1;
		const { scene } = makeScene();
		await expect(spinAround(camera, scene, 1)).rejects.toThrow(RangeError);
		expect(camera.alpha).toBe(0);
	});

	it("cancels pending inertia so it does not add to the glide", async () => {
		const camera = createArcRotateCamera(0, 1.1, 7, { x: 0, y: 0, z: 0 });
		camera.inertialAlphaOffset = 5;
		const { scene, frame } = makeScene();
		const promise = spinAround(camera, scene, 0.5);
		frame();
		expect(camera.inertialAlphaOffset).toBe(0);
		let done = false;
		void promise.then(() => (done = true));
		for (let i = 0; i < 100000 && !done; i++) {
			frame();
			await Promise.resolve();
		}
		await promise;
		expect(camera.alpha).toBe(Math.PI);
	});
});
