import {
    addToScene,
    enableThinInstanceDynamicDrawCount,
    invalidateRenderBundles,
    registerScene,
    setThinInstanceDrawCount,
    setThinInstances,
} from "@babylonjs/lite";
import type { EngineContext, Mesh, SceneContext, ThinInstanceData } from "@babylonjs/lite";

/** Frames drawn at full size before measuring: pipelines, first GPU upload, first bundle recording. */
const WARMUP_FRAMES = 20;
/** Frames measured per call. Every frame draws a crowd size chosen by the seeded generator below. */
const MEASURED_FRAMES = 300;
/** Fixed seed, so both kinds see the same sequence of crowd sizes. */
const SEED = 0x2f6e2b1;

/**
 * Library-internal draw state in Babylon Lite 1.48.0. The renderer uses indirect arguments whenever
 * `_drawArgsBuffer` exists, and it creates that buffer the first time a thin-instance count changes
 * unless the mesh was opted in with `enableThinInstanceDynamicDrawCount`. These fields are not public API.
 */
interface DrawArgsState {
    _drawArgsBuffer?: GPUBuffer | null;
    _drawArgsInstanceCount?: number;
}

/** Small seeded PRNG (mulberry32). Returns values in [0, 1). */
function seededRandom(seed: number): () => number {
    let state = seed >>> 0;
    return () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let t = state;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/**
 * Measure the mean frame time (ms) of a crowd drawn as thin instances of `mesh`, with the given draw kind.
 *
 * `people` holds one 4x4 matrix (16 numbers) per person. Each measured frame draws a size in
 * [1, everybody], so the crowd grows and shrinks. `time()` draws one frame and returns its duration in ms.
 *
 * The mesh is added to the scene and the scene is registered here, so both must be unregistered on entry.
 */
export async function measureCrowd(
    engine: EngineContext, scene: SceneContext, mesh: Mesh, people: Float32Array,
    draws: "direct" | "indirect", time: () => Promise<number>,
): Promise<number> {
    if (draws !== "direct" && draws !== "indirect") throw new RangeError(`Unknown draw kind "${String(draws)}"`);
    const everybody = people.length / 16;
    if (!Number.isInteger(everybody) || everybody < 1) {
        throw new RangeError(`people must hold 16 numbers per person; got ${people.length} numbers`);
    }

    // Fixed capacity = everybody. The active count changes per frame; the buffer does not.
    setThinInstances(mesh, people, everybody);
    if (draws === "indirect") enableThinInstanceDynamicDrawCount(mesh);
    addToScene(scene, mesh);
    await registerScene(scene);

    const ti = mesh.thinInstances as (ThinInstanceData & DrawArgsState) | null | undefined;
    if (!ti) throw new Error("measureCrowd: mesh has no thin instances after setThinInstances");

    for (let i = 0; i < WARMUP_FRAMES; i++) await time();

    const random = seededRandom(SEED);
    let previous = everybody;
    let total = 0;
    for (let frame = 0; frame < MEASURED_FRAMES; frame++) {
        const size = 1 + Math.floor(random() * everybody);
        setThinInstanceDrawCount(mesh, size);

        if (draws === "direct") {
            // A count change makes the renderer switch this mesh to indirect args for good. Undo that
            // so the draw stays a direct drawIndexed with the current count. A changed count also
            // needs the cached render bundle re-recorded, or it would replay the old count.
            if (ti._drawArgsBuffer) {
                ti._drawArgsBuffer.destroy();
                ti._drawArgsBuffer = null;
            }
            ti._drawArgsInstanceCount = undefined;
            if (size !== previous) invalidateRenderBundles(engine);
        }
        previous = size;

        total += await time();
    }
    return total / MEASURED_FRAMES;
}
