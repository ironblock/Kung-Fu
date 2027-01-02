import { invalidateRenderBundles, setMeshVisible } from "@babylonjs/lite";

// Pre-order list of [node, visible] for every descendant of `node`.
function descendantFlags(node, out = []) {
    for (const child of node.children) {
        out.push([child, child.visible]);
        descendantFlags(child, out);
    }
    return out;
}

// Set only `root`'s own flag. setMeshVisible cascades to children, so each
// descendant is put back to the flag it had before. Pre-order, so that a
// descendant's own restore is the last write that touches it.
function setOwnVisible(root, visible, flags) {
    setMeshVisible(root, visible);
    for (const [node, flag] of flags) setMeshVisible(node, flag !== false);
}

// Milliseconds each mesh adds to a frame, with every other mesh still drawn.
// Hiding a mesh makes the next frame re-record the opaque render bundle, and
// so does the baseline once invalidated, so both frames pay the same cost.
export async function costOfEach(scene, time) {
    const engine = scene.surface.engine;
    const costs = new Map();

    invalidateRenderBundles(engine);
    const all = await time();

    for (const mesh of scene.meshes) {
        if (mesh.visible === false) {
            costs.set(mesh.name, 0);
            continue;
        }
        const flags = descendantFlags(mesh);
        let without;
        setOwnVisible(mesh, false, flags);
        try {
            without = await time();
        } finally {
            setOwnVisible(mesh, true, flags);
        }
        costs.set(mesh.name, all - without);
    }
    return costs;
}
