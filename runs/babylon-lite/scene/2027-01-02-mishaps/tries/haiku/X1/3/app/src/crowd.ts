import {
    enableThinInstanceDynamicDrawCount,
    setThinInstanceMatrix,
    setThinInstances,
    type Mat4,
    type Mesh,
} from "@babylonjs/lite";

export interface Crowd {
    setCount(count: number): void;
}

/**
 * All-zero matrix. A zero-scale instance collapses to a point, so it produces no
 * fragments. Hidden people are drawn this way instead of by shrinking the count,
 * because in Babylon Lite 1.48.0 any change to a thin-instanced mesh's count
 * permanently switches a direct draw to indirect arguments. Keeping the count
 * fixed keeps "direct" direct and "indirect" indirect in every frame.
 */
const HIDDEN = new Float32Array(16);

// A Float32Array holds 16 numbers at runtime. Its static `length` is `number`, not the literal `16` that `Mat4` requires.
function asMat4(values: Float32Array): Mat4 {
    return values as unknown as Mat4;
}

/**
 * Draw `people` (one 4x4 matrix per person, 16 numbers each) as thin instances of
 * `mesh`, in one draw call, either direct or indirect.
 *
 * Call this before the mesh is added to the scene and the scene is registered.
 * Every person is visible until the first `setCount` call.
 *
 * Both modes always draw every person, with hidden ones zero-scaled. That way the
 * two crowds do identical vertex work, and the only difference is the draw call.
 *
 * `people` is copied. The copy is updated only by `setCount`, which reads the
 * matrix of each person that it reveals from `people` at that moment.
 */
export function makeCrowd(mesh: Mesh, people: Float32Array, draws: "direct" | "indirect"): Crowd {
    if (draws !== "direct" && draws !== "indirect") {
        throw new RangeError(`draws must be "direct" or "indirect", got ${String(draws)}`);
    }
    if (people.length === 0 || people.length % 16 !== 0) {
        throw new RangeError(`people must hold 16 numbers per person, got ${people.length} numbers`);
    }

    const total = people.length / 16;
    // The mesh reads this array when it uploads. Keep a private copy so the caller's array is not zeroed.
    const matrices = new Float32Array(people);
    setThinInstances(mesh, matrices, total);

    if (draws === "indirect") {
        // Allocate the stable indirect draw-args buffer now. Without this call, the
        // first frame would use a direct draw.
        enableThinInstanceDynamicDrawCount(mesh);
    }

    let visible = total;

    return {
        setCount(count: number): void {
            if (!Number.isInteger(count) || count < 0 || count > total) {
                throw new RangeError(`count must be an integer from 0 to ${total}, got ${count}`);
            }
            // Walk only the people whose visibility changes.
            for (let i = visible; i < count; i++) {
                setThinInstanceMatrix(mesh, i, asMat4(people.subarray(i * 16, i * 16 + 16)));
            }
            for (let i = count; i < visible; i++) {
                setThinInstanceMatrix(mesh, i, asMat4(HIDDEN));
            }
            visible = count;
        },
    };
}
