import {
    enableThinInstanceDynamicDrawCount,
    setMeshVisible,
    setThinInstanceCount,
    setThinInstances,
} from "@babylonjs/lite";
import type { Mesh } from "@babylonjs/lite";

export interface Crowd {
    setCount(count: number): void;
}

const FLOATS_PER_MATRIX = 16;

/**
 * Field the library keeps on its thin-instance data (Babylon Lite 1.48.0). It is not in the public
 * typings. The renderer compares it with the live instance count to decide between a direct draw
 * and an indirect one, so it is the only hook that can keep a direct draw direct.
 */
interface DrawArgsState {
    _drawArgsInstanceCount?: number;
}

/**
 * Create a crowd that draws the first `count` entries of `people` as thin instances of `mesh`,
 * in one draw call. Call this before the mesh is added to a scene and the scene is registered.
 *
 * `people` holds one 4x4 matrix (16 floats) per person. The array is used directly, not copied.
 * `setCount` changes how many of its leading matrices are drawn. The count starts at everybody.
 *
 * - `"direct"`: every frame is a direct draw (`drawIndexed`). Count changes call
 *   `setMeshVisible` twice, which makes the renderer re-record its cached opaque bundles. A direct
 *   draw bakes its instance count into the bundle, so without this the old count would keep drawing.
 * - `"indirect"`: every frame is an indirect draw (`drawIndexedIndirect`), with the count held in a
 *   GPU arguments buffer. Count changes do not re-record bundles.
 *
 * Both modes change the count with `setThinInstanceCount`, so both pay the same matrix upload on
 * each change. The mesh must not have children in `"direct"` mode, because `setMeshVisible`
 * cascades to descendants.
 */
export function makeCrowd(mesh: Mesh, people: Float32Array, draws: "direct" | "indirect"): Crowd {
    if (draws !== "direct" && draws !== "indirect") {
        throw new RangeError(`draws must be "direct" or "indirect", got ${String(draws)}`);
    }
    if (people.length % FLOATS_PER_MATRIX !== 0) {
        throw new RangeError(`people must hold 16 numbers per person, got ${people.length} numbers`);
    }
    const total = people.length / FLOATS_PER_MATRIX;

    // Capacity and starting count are both everybody, so the first GPU sync uploads every matrix.
    setThinInstances(mesh, people, total);
    const ti = mesh.thinInstances;
    if (!ti) {
        throw new Error("makeCrowd: the mesh has no thin instances after setThinInstances");
    }
    const state = ti as unknown as DrawArgsState;

    if (draws === "indirect") {
        // Allocate the GPU arguments buffer on the first sync and keep it for the life of the mesh.
        enableThinInstanceDynamicDrawCount(mesh);
    } else {
        // Match the library's own count, so that it does not switch to indirect args on the first
        // count change.
        state._drawArgsInstanceCount = total;
    }

    let count = total;
    return {
        setCount(next: number): void {
            if (!Number.isInteger(next) || next < 0 || next > total) {
                throw new RangeError(`count must be an integer from 0 to ${total}, got ${next}`);
            }
            if (next === count) return;
            count = next;

            setThinInstanceCount(mesh, next);
            if (draws === "direct") {
                state._drawArgsInstanceCount = next;
                // Toggling visibility is the public way to invalidate cached opaque bundles.
                const visible = mesh.visible !== false;
                setMeshVisible(mesh, !visible);
                setMeshVisible(mesh, visible);
            }
        },
    };
}
