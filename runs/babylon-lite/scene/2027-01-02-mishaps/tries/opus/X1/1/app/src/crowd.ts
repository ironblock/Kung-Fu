import {
    createTransformNode,
    enableThinInstanceDynamicDrawCount,
    setMeshVisible,
    setThinInstanceCount,
    setThinInstances,
} from "@babylonjs/lite";
import type { Mesh } from "@babylonjs/lite";

export interface Crowd {
    setCount(count: number): void;
}

/**
 * Draws `people` (one 4x4 matrix each) as thin instances of `mesh`, in one draw call.
 * Call it before the mesh is added to the scene and the scene is registered.
 */
export function makeCrowd(mesh: Mesh, people: Float32Array, draws: "direct" | "indirect"): Crowd {
    let current = people.length / 16;
    setThinInstances(mesh, people, current);

    if (draws === "indirect") {
        // Without this, draws stay direct until the count first changes.
        enableThinInstanceDynamicDrawCount(mesh);
    }

    // Never added to a scene; see rerecordBundles.
    const bundleKey = createTransformNode("crowd-bundle-key");

    /** A direct draw has its count baked into cached render bundles. Any visibility change makes
     *  Lite record them again, so flip a node nobody sees. (`invalidateRenderBundles` would do it
     *  too, but needs the engine.) */
    function rerecordBundles(): void {
        setMeshVisible(bundleKey, bundleKey.visible === false);
    }

    return {
        setCount(count) {
            if (count === current) return;
            current = count;
            setThinInstanceCount(mesh, count);

            if (draws === "direct") {
                // Lite 1.48.0 switches a mesh to indirect draws for good once its count differs from
                // the one it first drew with, and has no public way to opt out. That first count is
                // kept in this internal field; clearing it makes Lite take the new count as the first.
                // Check this again when upgrading Lite.
                const internals = mesh.thinInstances as { _drawArgsInstanceCount?: number };
                internals._drawArgsInstanceCount = undefined;
                rerecordBundles();
            }
        },
    };
}
