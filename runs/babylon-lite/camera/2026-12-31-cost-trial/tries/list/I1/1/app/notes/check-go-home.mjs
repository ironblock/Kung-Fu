// Throwaway check of the three goHome() cases against the real library code.
import {
	createArcRotateCamera,
	attachControl,
	interpolateArcRotateCamera,
} from "@babylonjs/lite";

function makeCanvas() {
	const l = new Map();
	return {
		addEventListener(ev, h) { if (!l.has(ev)) l.set(ev, []); l.get(ev).push(h); },
		removeEventListener() {},
		setPointerCapture() {},
		releasePointerCapture() {},
		fire(ev, e) { for (const h of l.get(ev) ?? []) h(e); },
	};
}

// Same frame semantics as the engine: walk _beforeRender with a live for...of loop.
function frame(scene, ms = 16) {
	for (const cb of scene._beforeRender) cb(ms);
}

function track(p) {
	const r = { state: "pending", reason: null };
	p.then(() => { r.state = "resolves"; }, (e) => { r.state = "rejects"; r.reason = e.message; });
	return r;
}

async function settle() { await new Promise((res) => setTimeout(res, 0)); }

// (a) flick: drag + release so inertia is still coasting, then goHome with no more input.
{
	const scene = { _beforeRender: [] };
	const canvas = makeCanvas();
	const cam = createArcRotateCamera(1, 1, 10, { x: 0, y: 0, z: 0 });
	attachControl(cam, canvas, scene);
	canvas.fire("pointerdown", { button: 0, pointerId: 1, pointerType: "mouse", clientX: 100, clientY: 100 });
	canvas.fire("pointermove", { pointerId: 1, clientX: 160, clientY: 100 });
	canvas.fire("pointerup", { pointerId: 1 });
	const p = track(interpolateArcRotateCamera(cam, scene, { alpha: 0, radius: 4 }));
	await settle();
	for (let i = 0; i < 2000 && p.state === "pending"; i++) frame(scene);
	await settle();
	console.log("(a) flick ->", p.state, p.reason ?? "");
}

// (b) transition under way, mouse drag during it.
{
	const scene = { _beforeRender: [] };
	const canvas = makeCanvas();
	const cam = createArcRotateCamera(1, 1, 10, { x: 0, y: 0, z: 0 });
	attachControl(cam, canvas, scene);
	const p = track(interpolateArcRotateCamera(cam, scene, { alpha: 0, radius: 4 }));
	await settle();
	for (let i = 0; i < 10; i++) frame(scene);
	canvas.fire("pointerdown", { button: 0, pointerId: 1, pointerType: "mouse", clientX: 100, clientY: 100 });
	canvas.fire("pointermove", { pointerId: 1, clientX: 130, clientY: 100 });
	canvas.fire("pointerup", { pointerId: 1 });
	await settle();
	for (let i = 0; i < 2000 && p.state === "pending"; i++) frame(scene);
	await settle();
	console.log("(b) drag    ->", p.state, p.reason ?? "");
}

// (c) about half way, second goHome call.
{
	const scene = { _beforeRender: [] };
	const canvas = makeCanvas();
	const cam = createArcRotateCamera(1, 1, 10, { x: 0, y: 0, z: 0 });
	attachControl(cam, canvas, scene);
	const first = track(interpolateArcRotateCamera(cam, scene, { alpha: 0, radius: 4 }));
	await settle();
	for (let i = 0; i < 15; i++) frame(scene);
	const midAlpha = cam.alpha, midRadius = cam.radius;
	const second = track(interpolateArcRotateCamera(cam, scene, { alpha: 0, radius: 4 }));
	await settle();
	for (let i = 0; i < 2000 && (first.state === "pending" || second.state === "pending"); i++) frame(scene);
	await settle();
	console.log(`(c) mid alpha=${midAlpha.toFixed(3)} radius=${midRadius.toFixed(3)}`);
	console.log("(c) first   ->", first.state, first.reason ?? "");
	console.log("(c) second  ->", second.state, second.reason ?? "");
}
