// Behavioural check for interpolateArcRotateCamera against the real library.
// Uses a fake canvas and a fake scene whose _beforeRender list is walked the
// same way the engine does (`for (const cb of ctx._beforeRender) cb(d)`).
import {
	createArcRotateCamera,
	attachControl,
	interpolateArcRotateCamera,
} from "@babylonjs/lite";

function makeCanvas() {
	const listeners = new Map();
	return {
		addEventListener(type, fn) {
			if (!listeners.has(type)) listeners.set(type, []);
			listeners.get(type).push(fn);
		},
		removeEventListener(type, fn) {
			const arr = listeners.get(type) ?? [];
			const i = arr.indexOf(fn);
			if (i >= 0) arr.splice(i, 1);
		},
		setPointerCapture() {},
		releasePointerCapture() {},
		fire(type, ev) {
			for (const fn of listeners.get(type) ?? []) fn({ preventDefault() {}, pointerId: 1, pointerType: "mouse", ...ev });
		},
	};
}

function makeScene() {
	return { _beforeRender: [] };
}

function runFrames(scene, n) {
	for (let i = 0; i < n; i++) {
		for (const cb of scene._beforeRender) cb(16);
	}
}

async function flush() {
	for (let i = 0; i < 5; i++) await Promise.resolve();
}

function track(promise) {
	const state = { outcome: "pending", error: undefined };
	promise.then(
		() => { state.outcome = "resolves"; },
		(e) => { state.outcome = "rejects"; state.error = e?.message; },
	);
	return state;
}

function newSetup() {
	const scene = makeScene();
	const canvas = makeCanvas();
	const camera = createArcRotateCamera(1.2, 1.0, 10, { x: 0, y: 0, z: 0 });
	const detach = attachControl(camera, canvas, scene);
	return { scene, canvas, camera, detach };
}

const GOAL = { alpha: 0, radius: 4 };

// (a) flick, then goHome with no further input
async function scenarioA() {
	const { scene, canvas, camera } = newSetup();
	// Flick: press, drag, release. Inertia accumulates in inertialAlphaOffset.
	canvas.fire("pointerdown", { button: 0, clientX: 100, clientY: 100 });
	canvas.fire("pointermove", { clientX: 140, clientY: 100 });
	canvas.fire("pointermove", { clientX: 180, clientY: 100 });
	canvas.fire("pointerup", { button: 0, clientX: 180, clientY: 100 });
	runFrames(scene, 1); // camera is coasting
	const before = { offset: camera.inertialAlphaOffset };
	const p = interpolateArcRotateCamera(camera, scene, GOAL);
	const st = track(p);
	for (let i = 0; i < 2000 && st.outcome === "pending"; i++) {
		runFrames(scene, 1);
		await flush();
	}
	return { scenario: "a", inertiaAtCall: before.offset, outcome: st.outcome, error: st.error, alpha: camera.alpha, radius: camera.radius };
}

// (b) transition under way, user drags with mouse
async function scenarioB() {
	const { scene, canvas, camera } = newSetup();
	const p = interpolateArcRotateCamera(camera, scene, GOAL);
	const st = track(p);
	runFrames(scene, 5);
	await flush();
	canvas.fire("pointerdown", { button: 0, clientX: 100, clientY: 100 });
	canvas.fire("pointermove", { clientX: 130, clientY: 100 });
	canvas.fire("pointerup", { button: 0, clientX: 130, clientY: 100 });
	for (let i = 0; i < 2000 && st.outcome === "pending"; i++) {
		runFrames(scene, 1);
		await flush();
	}
	return { scenario: "b", outcome: st.outcome, error: st.error };
}

// (c) transition about half way, goHome called a second time
async function scenarioC() {
	const { scene, camera } = newSetup();
	const first = interpolateArcRotateCamera(camera, scene, GOAL);
	const stFirst = track(first);
	// Run until roughly half way to the goal.
	for (let i = 0; i < 400 && Math.abs(camera.alpha - GOAL.alpha) > 0.6; i++) {
		runFrames(scene, 1);
	}
	const alphaAtSecondCall = camera.alpha;
	const second = interpolateArcRotateCamera(camera, scene, GOAL);
	const stSecond = track(second);
	for (let i = 0; i < 2000 && (stFirst.outcome === "pending" || stSecond.outcome === "pending"); i++) {
		runFrames(scene, 1);
		await flush();
	}
	return {
		scenario: "c",
		alphaAtSecondCall,
		first: { outcome: stFirst.outcome, error: stFirst.error },
		second: { outcome: stSecond.outcome, error: stSecond.error },
	};
}

const results = [await scenarioA(), await scenarioB(), await scenarioC()];
console.log(JSON.stringify(results, null, 2));
