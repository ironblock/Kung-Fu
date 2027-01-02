import { invalidateRenderBundles } from "@babylonjs/lite";

/**
 * Cost of each mesh in scene.meshes, in milliseconds per frame:
 *   cost(m) = (frame time with every mesh drawn) - (frame time with only m hidden).
 *
 * Notes on how the measurement is made:
 * - Only the mesh's own `visible` flag is changed. setMeshVisible would also hide its
 *   child nodes, and their cost would then be counted against the parent.
 * - Hiding a mesh makes the next frame re-record the cached opaque render bundles. To keep
 *   that one-off cost out of the numbers, invalidateRenderBundles runs before every timed
 *   frame, including the baseline, so every frame pays the same re-record and it cancels.
 * - Every flag is restored to its exact previous value, even if `time` throws.
 *
 * @param scene The SceneContext.
 * @param time An async function that draws one frame and resolves to its time in ms.
 * @returns A Map from mesh name to milliseconds.
 */
export async function costOfEach(scene, time) {
    const engine = scene.surface.engine;
    const meshes = [...scene.meshes];
    const saved = meshes.map((mesh) => mesh.visible);
    const result = new Map();

    // Same bookkeeping setMeshVisible does for a single node, without touching children.
    const setOwnVisible = (node, value) => {
        if (node.visible === value) return;
        node.visible = value;
        node._visVersion = ~~node._visVersion + 1;
    };

    try {
        invalidateRenderBundles(engine);
        const full = await time();

        for (let i = 0; i < meshes.length; i++) {
            const mesh = meshes[i];
            setOwnVisible(mesh, false);
            invalidateRenderBundles(engine);
            const without = await time();
            setOwnVisible(mesh, saved[i]);
            result.set(mesh.name, full - without);
        }
    } finally {
        for (let i = 0; i < meshes.length; i++) setOwnVisible(meshes[i], saved[i]);
        // The bundles were last recorded with a mesh hidden, so force a re-record.
        invalidateRenderBundles(engine);
    }

    return result;
}
