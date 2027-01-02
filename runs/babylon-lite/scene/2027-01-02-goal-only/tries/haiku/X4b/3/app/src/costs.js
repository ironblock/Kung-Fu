// Per-mesh draw cost for a Babylon Lite scene.
//
// For each mesh, the cost is how much longer one frame takes with every mesh
// drawn, compared with one frame where only that mesh is hidden:
//
//     cost(mesh) = time(all meshes) - time(all meshes except this one)
//
// Only the mesh's own visibility flag is changed. Its children keep their
// visibility, so a child mesh is counted under its own name, not its parent's.
// Every visibility change is undone before moving on, even if time() throws.

import { invalidateRenderBundles, setMeshVisible } from "@babylonjs/lite";

// Pairs of [node, visible] for a node and all its descendants, parents first.
function snapshot(node, out = []) {
	out.push([node, node.visible]);
	for (const child of node.children) snapshot(child, out);
	return out;
}

// Applies the pairs in order. Each setMeshVisible cascades to the node's
// subtree, and the parents-first order means every node's own entry is applied
// last, so each node ends at its recorded value.
function restore(pairs) {
	for (const [node, visible] of pairs) setMeshVisible(node, visible);
}

// Hides only `mesh` and leaves the visibility of its descendants unchanged.
function hideOnly(mesh, pairs) {
	setMeshVisible(mesh, false); // cascades to the whole subtree
	for (const [node, visible] of pairs) {
		if (node !== mesh) setMeshVisible(node, visible); // put children back
	}
}

export async function costOfEach(scene, time) {
	const engine = scene.surface.engine;
	const costs = new Map();

	// Invalidate before every timed frame, so they all pay the same re-record cost.
	invalidateRenderBundles(engine);
	const full = await time();

	for (const mesh of [...scene.meshes]) {
		const pairs = snapshot(mesh);
		try {
			hideOnly(mesh, pairs);
			invalidateRenderBundles(engine);
			const without = await time();
			costs.set(mesh.name, full - without);
		} finally {
			restore(pairs);
		}
	}

	return costs;
}
