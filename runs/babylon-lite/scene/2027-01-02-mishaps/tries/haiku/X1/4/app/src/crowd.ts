import {
    enableThinInstanceDynamicDrawCount,
    setThinInstanceCount,
    setThinInstanceMatrix,
    setThinInstances,
} from "@babylonjs/lite";
import type { Mat4, Mesh } from "@babylonjs/lite";

export interface Crowd {
    setCount(count: number): void;
}

const MATRIX_FLOATS = 16;
const ZERO_MATRIX = new Float32Array(MATRIX_FLOATS) as unknown as Mat4;

function checkCount(count: number, total: number): void {
    if (!Number.isInteger(count) || count < 0 || count > total) {
        throw new RangeError(`crowd count ${count} must be an integer from 0 to ${total}`);
    }
}

/**
 * Draw `people` (one 4x4 matrix per person, 16 numbers each) as thin instances of `mesh`,
 * in one draw call per frame. Call before the mesh is added to a scene.
 *
 * - "indirect": the draw reads its instance count from a GPU args buffer. `setCount` changes
 *   that count with no re-record of cached render bundles.
 * - "direct": the draw is a `drawIndexed` with the total person count, in every frame.
 *   Lite 1.48.0 promotes a direct thin-instance draw to indirect as soon as its count changes,
 *   so the count never changes here. People past `count` get zeroed matrices, which rasterize
 *   nothing. Every person is therefore vertex-processed on each frame, unlike the indirect crowd.
 */
export function makeCrowd(mesh: Mesh, people: Float32Array, draws: "direct" | "indirect"): Crowd {
    if (draws !== "direct" && draws !== "indirect") {
        throw new RangeError(`unknown crowd draw kind "${String(draws)}"`);
    }
    if (people.length % MATRIX_FLOATS !== 0) {
        throw new RangeError("crowd people must hold 16 numbers per person");
    }
    const total = people.length / MATRIX_FLOATS;

    if (draws === "indirect") {
        setThinInstances(mesh, people.slice(), total);
        enableThinInstanceDynamicDrawCount(mesh);
        return {
            setCount(count: number): void {
                checkCount(count, total);
                setThinInstanceCount(mesh, count);
            },
        };
    }

    const matrices = people.slice();
    setThinInstances(mesh, matrices, total);
    let shown = total;
    return {
        setCount(count: number): void {
            checkCount(count, total);
            const lo = Math.min(shown, count);
            const hi = Math.max(shown, count);
            for (let i = lo; i < hi; i++) {
                const matrix = i < count
                    ? people.subarray(i * MATRIX_FLOATS, (i + 1) * MATRIX_FLOATS) as unknown as Mat4
                    : ZERO_MATRIX;
                setThinInstanceMatrix(mesh, i, matrix);
            }
            shown = count;
        },
    };
}
