import {
    enableThinInstanceDynamicDrawCount,
    setSubtreeVisible,
    setThinInstanceCount,
    setThinInstances,
    type Mesh,
} from "@babylonjs/lite";

export interface Crowd {
    setCount(count: number): void;
}

type ThinInstances = NonNullable<Mesh["thinInstances"]>;

/**
 * Internal Babylon Lite field (1.48.0). The renderer promotes a direct thin-instance draw to
 * indirect arguments as soon as the active count differs from the count it first saw. Keeping
 * this equal to the current count keeps the draw direct. It is not in the public typings.
 */
type ThinInstancesWithDrawCount = ThinInstances & { _drawArgsInstanceCount?: number };

/**
 * Make cached opaque render bundles re-record on the next frame.
 *
 * Opaque bundles bake `drawIndexed(indexCount, count)` in at record time. The only public
 * trigger for re-recording is a visibility change, which bumps the global visibility epoch.
 * Toggling the mesh's visibility off and back on is the public way to do that. The mesh ends
 * up visible in the same state it started in. Only called for meshes without children.
 */
function rerecordBundles(mesh: Mesh): void {
    const visible = mesh.visible !== false;
    setSubtreeVisible(mesh, !visible);
    setSubtreeVisible(mesh, visible);
}

/**
 * Draw `people` as thin instances of `mesh`, in one draw call.
 *
 * - `"indirect"`: the draw reads its instance count from a GPU indirect-arguments buffer.
 *   `setCount` rewrites that buffer and does not invalidate bundles.
 * - `"direct"`: the draw uses a direct `drawIndexed` call with the CPU-side count in every
 *   frame. Changing the count is done in a way that keeps the library from promoting the draw
 *   to indirect, and it forces cached bundles to re-record so the new count takes effect.
 *
 * Call this before the mesh is added to the scene and the scene is registered.
 *
 * @param people Column-major 4x4 matrices, 16 floats per person. The array is used live, so
 *   changes to its contents need `flushThinInstances(mesh)` to reach the GPU.
 */
export function makeCrowd(mesh: Mesh, people: Float32Array, draws: "direct" | "indirect"): Crowd {
    if (draws !== "direct" && draws !== "indirect") {
        throw new RangeError(`makeCrowd: draws must be "direct" or "indirect", got ${String(draws)}`);
    }
    if (people.length % 16 !== 0) {
        throw new RangeError(`makeCrowd: people.length must be a multiple of 16, got ${people.length}`);
    }
    if (draws === "direct" && mesh.children.length > 0) {
        throw new Error("makeCrowd: a direct crowd mesh must not have children (its visibility is toggled to re-record bundles)");
    }

    const total = people.length / 16;
    setThinInstances(mesh, people, total);
    const ti = mesh.thinInstances as ThinInstancesWithDrawCount;
    if (!ti) throw new Error("makeCrowd: thin instances were not created");

    if (draws === "indirect") {
        enableThinInstanceDynamicDrawCount(mesh);
    }

    let current = total;

    return {
        setCount(count: number): void {
            if (!Number.isInteger(count) || count < 0 || count > total) {
                throw new RangeError(`setCount: count must be an integer from 0 to ${total}, got ${count}`);
            }
            if (count === current) return;
            current = count;

            setThinInstanceCount(mesh, count);

            if (draws === "direct") {
                ti._drawArgsInstanceCount = count;
                rerecordBundles(mesh);
            }
        },
    };
}
