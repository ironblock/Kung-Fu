import {
    addToScene,
    enableThinInstanceDynamicDrawCount,
    registerScene,
    setThinInstanceCount,
    setThinInstances,
    whenSceneBuildsComplete,
} from "@babylonjs/lite";
import type { EngineContext, Mesh, SceneContext } from "@babylonjs/lite";

/** Frames drawn before measuring: pipeline builds and the first draw-argument setup land here. */
const WARMUP_FRAMES = 30;
/** Frames averaged into the result. */
const MEASURED_FRAMES = 300;
/** Fixed seed so both draw kinds see the same sequence of crowd sizes. */
const SEED = 0x5eed;

/** Small seeded PRNG (mulberry32), returning floats in [0, 1). */
function seededRandom(seed: number): () => number {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/**
 * Draws a crowd as thin instances of `mesh` with either direct or indirect draw calls, with the crowd size
 * changing every frame between 1 and everybody, and returns the mean frame time in milliseconds.
 *
 * Direct draws cannot be kept for a crowd whose size changes on this Babylon Lite release: the first size
 * change makes the library allocate indirect draw arguments for the mesh (see `syncThinInstanceForDraw`).
 * So for `"direct"` this function throws as soon as that happens, instead of reporting an indirect timing
 * under the direct name. For `"indirect"` it throws if the mesh was not drawn through indirect arguments.
 *
 * @param engine - Engine the scene belongs to (not needed by the calls made here).
 * @param scene - Scene to add the mesh to and register. Must not be registered yet.
 * @param mesh - Mesh used as the prototype for every person. Must not be in the scene yet.
 * @param people - 16 numbers (a 4 by 4 matrix) per person; its length must be a multiple of 16.
 * @param draws - `"direct"` or `"indirect"` draw calls.
 * @param time - Draws one frame and resolves with the time it took, in milliseconds.
 * @returns The mean frame time in milliseconds over the measured frames.
 */
export async function measureCrowd(
    engine: EngineContext,
    scene: SceneContext,
    mesh: Mesh,
    people: Float32Array,
    draws: "direct" | "indirect",
    time: () => Promise<number>,
): Promise<number> {
    void engine;

    const capacity = people.length / 16;
    if (!Number.isInteger(capacity) || capacity < 1) {
        throw new RangeError(`people must hold 16 numbers per person, with at least one person; got length ${people.length}`);
    }

    // Capacity is everybody; the active count changes every frame below.
    setThinInstances(mesh, people, capacity);
    if (draws === "indirect") {
        enableThinInstanceDynamicDrawCount(mesh);
    }
    addToScene(scene, mesh);
    await registerScene(scene);
    await whenSceneBuildsComplete(scene);

    const random = seededRandom(SEED);
    const nextSize = () => 1 + Math.floor(random() * capacity);

    // Check, after each drawn frame, that the requested kind is the one the library used.
    const checkDrawKind = (): void => {
        // Internal field of the pinned release (not in the public typings): set by syncThinInstanceDrawArgs
        // once the mesh has indirect draw arguments.
        const internal = mesh.thinInstances as { _drawArgsBuffer?: unknown } | null | undefined;
        const hasIndirectArgs = internal?._drawArgsBuffer != null;
        if (draws === "direct" && hasIndirectArgs) {
            throw new Error(
                "measureCrowd: direct draws could not be kept. The crowd size changed, so Babylon Lite switched this mesh to indirect draw arguments. Direct is not measurable for a changing crowd on this release.",
            );
        }
        if (draws === "indirect" && !hasIndirectArgs) {
            throw new Error("measureCrowd: indirect draw arguments were not created, so the mesh was not drawn through indirect draws.");
        }
    };

    for (let i = 0; i < WARMUP_FRAMES; i++) {
        setThinInstanceCount(mesh, nextSize());
        await time();
        checkDrawKind();
    }

    let total = 0;
    for (let i = 0; i < MEASURED_FRAMES; i++) {
        setThinInstanceCount(mesh, nextSize());
        total += await time();
        checkDrawKind();
    }
    return total / MEASURED_FRAMES;
}
