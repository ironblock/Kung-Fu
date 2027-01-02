import { invalidateRenderBundles, setMeshVisible } from "@babylonjs/lite";

// Measures how much each mesh adds to the frame time.
//
// For every mesh: the mesh is hidden, one frame is timed, and the mesh is shown again.
// Its cost is (frame time with everything) - (frame time without this mesh).
//
// Notes:
// - setMeshVisible cascades to child nodes, so the mesh's children are shown again
//   while it is hidden. Only the mesh's own drawing is removed.
// - Every visibility change makes the next frame re-record the cached render bundles.
//   To keep that cost out of the comparison, the bundles are invalidated before every
//   timed frame, including the baseline. So all timed frames carry the same overhead.
// - Every flag is put back exactly as it was (including undefined), even if a frame throws.
export async function costOfEach(scene, time) {
	const engine = scene.surface.engine;
	const meshes = [...scene.meshes];

	// Original visible value of every node under each mesh (undefined means "visible").
	const saved = new Map();
	const descendants = (node) => {
		const out = [];
		const stack = [...node.children];
		while (stack.length) {
			const n = stack.pop();
			out.push(n);
			for (const c of n.children) stack.push(c);
		}
		return out;
	};
	for (const mesh of meshes) {
		saved.set(mesh, mesh.visible);
		for (const d of descendants(mesh)) saved.set(d, d.visible);
	}

	// Set `root` to `value`, then put each descendant back to its original value.
	const setTree = (root, value) => {
		setMeshVisible(root, value);
		for (const d of descendants(root)) setMeshVisible(d, saved.get(d));
	};

	const timedFrame = async () => {
		invalidateRenderBundles(engine);
		return await time();
	};

	const result = new Map();
	const full = await timedFrame();

	for (const mesh of meshes) {
		let without;
		setTree(mesh, false);
		try {
			without = await timedFrame();
		} finally {
			setTree(mesh, saved.get(mesh));
		}
		result.set(mesh.name, full - without);
	}

	return result;
}
