import {
    addToScene,
    enableThinInstanceDynamicDrawCount,
    registerScene,
    setThinInstanceDrawCount,
    setThinInstances,
} from "@babylonjs/lite";
import type { EngineContext, Mesh, SceneContext } from "@babylonjs/lite";

const FLOATS_PER_PERSON = 16;
const WARMUP_FRAMES = 10;
const MEASURED_FRAMES = 200;
const SEED = 0x9e3779b9;

/**
 * Draws a crowd as thin instances of `mesh` and returns the mean frame time in milliseconds.
 *
 * Every frame draws a different number of people, between 1 and everybody, from a fixed seed,
 * so both kinds of draw see the same sequence of crowd sizes. Only the draw count changes
 * between frames; the matrices are uploaded once, so the timing is mostly the draw itself.
 *
 * Limitation in Babylon Lite 1.48.0: a thin-instance mesh drawn with direct draw calls switches
 * to indirect draw arguments the first time its count changes, and it never switches back.
 * A crowd whose size changes every frame therefore cannot be measured as direct draws. In that
 * case this function throws instead of returning an indirect-draw time labelled as direct.
 *
 * @throws If `draws` is `"direct"` and the draw count changes (it will switch to indirect), or
 * if `draws` is `"indirect"` and the mesh was not drawn with indirect arguments.
 */
export async function measureCrowd(
    engine: EngineContext,
    scene: SceneContext,
    mesh: Mesh,
    people: Float32Array,
    draws: "direct" | "indirect",
    time: () => Promise<number>,
): Promise<number> {
    if (scene.surface.engine !== engine) {
        throw new Error("measureCrowd: the scene belongs to a different engine");
    }
    if (people.length === 0 || people.length % FLOATS_PER_PERSON !== 0) {
        throw new RangeError(`measureCrowd: people must hold 16 numbers per person, got ${people.length}`);
    }
    const everybody = people.length / FLOATS_PER_PERSON;

    // Capacity is the whole crowd; the draw count is moved inside it each frame.
    setThinInstances(mesh, people, everybody);
    if (draws === "indirect") enableThinInstanceDynamicDrawCount(mesh);
    addToScene(scene, mesh);
    await registerScene(scene);

    const nextRandom = mulberry32(SEED);
    let total = 0;
    for (let frame = 0; frame < WARMUP_FRAMES + MEASURED_FRAMES; frame++) {
        // Frame 0 draws everybody; it also runs the first GPU sync that setThinInstanceDrawCount needs.
        if (frame > 0) setThinInstanceDrawCount(mesh, 1 + Math.floor(nextRandom() * everybody));

        const ms = await time();
        if (!Number.isFinite(ms)) throw new Error(`measureCrowd: time() returned ${ms}`);
        if (frame >= WARMUP_FRAMES) total += ms;

        const indirect = hasIndirectArgs(mesh);
        if (draws === "direct" && indirect) {
            throw new Error(
                "measureCrowd: direct draws are not kept when the crowd size changes; " +
                "Babylon Lite 1.48.0 switched this thin-instance mesh to indirect draw arguments",
            );
        }
        if (draws === "indirect" && !indirect) {
            throw new Error("measureCrowd: the mesh was not drawn with indirect arguments");
        }
    }
    return total / MEASURED_FRAMES;
}

/** True once Lite has created the indirect draw-argument buffer for this mesh's thin instances. */
function hasIndirectArgs(mesh: Mesh): boolean {
    // Not part of the public type in 1.48.0; the only way to see which draw path is in use.
    const ti = mesh.thinInstances as unknown as { _drawArgsBuffer?: unknown } | null | undefined;
    return ti?._drawArgsBuffer != null;
}

/** Small seeded PRNG (mulberry32), returns values in [0, 1). */
function mulberry32(seed: number): () => number {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
