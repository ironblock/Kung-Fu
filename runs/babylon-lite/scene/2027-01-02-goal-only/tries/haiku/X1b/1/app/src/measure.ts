import {
    addToScene,
    enableThinInstanceDynamicDrawCount,
    registerScene,
    setThinInstanceCount,
    setThinInstances,
} from "@babylonjs/lite";
import type { EngineContext, Mesh, SceneContext } from "@babylonjs/lite";

/** Frames drawn before timing starts, so pipeline and buffer creation are not measured. */
const WARMUP_FRAMES = 30;
/** Frames that are timed and averaged. */
const TIMED_FRAMES = 300;
/** Frames in one full sweep from 1 person up to everybody and back down. */
const SWEEP_FRAMES = 120;

/** Crowd size for a frame: a smooth sweep from 1 up to `everybody` and back down. */
function crowdSizeAt(frame: number, everybody: number): number {
    const phase = (1 - Math.cos((2 * Math.PI * frame) / SWEEP_FRAMES)) / 2; // 0 → 1 → 0
    return 1 + Math.round((everybody - 1) * phase);
}

/** True when the mesh's draws take their instance count from GPU draw arguments (indirect). */
function usesDrawArgs(mesh: Mesh): boolean {
    const ti = mesh.thinInstances as unknown as { _drawArgsBuffer?: unknown } | null | undefined;
    return ti?._drawArgsBuffer != null;
}

/**
 * Mean frame time, in milliseconds, for a crowd drawn as thin instances of `mesh` with the
 * given kind of draw call, while the crowd size changes every frame.
 *
 * `people` holds 16 numbers (one column-major 4x4 matrix) per person. Its length sets the
 * capacity; the crowd size sweeps between 1 and everybody.
 *
 * Babylon Lite 1.48.0 switches a mesh from direct to indirect draws the first time its instance
 * count changes, and never switches back. So `"direct"` cannot be measured with a changing crowd:
 * this function throws instead of reporting an indirect result under the direct label.
 */
export async function measureCrowd(
    engine: EngineContext, scene: SceneContext, mesh: Mesh, people: Float32Array,
    draws: "direct" | "indirect", time: () => Promise<number>,
): Promise<number> {
    const everybody = people.length / 16;
    if (!Number.isInteger(everybody) || everybody < 1) {
        throw new RangeError(`measureCrowd: people must hold 16 numbers per person, got ${people.length} numbers`);
    }

    // Capacity is everybody. `people` is kept as-is (not copied), so later count changes read it directly.
    setThinInstances(mesh, people, everybody);
    if (draws === "indirect") enableThinInstanceDynamicDrawCount(mesh);
    addToScene(scene, mesh);
    await registerScene(scene);

    const wantIndirect = draws === "indirect";
    let total = 0;
    for (let frame = 0; frame < WARMUP_FRAMES + TIMED_FRAMES; frame++) {
        setThinInstanceCount(mesh, crowdSizeAt(frame, everybody));
        const ms = await time();
        if (usesDrawArgs(mesh) !== wantIndirect) {
            throw new Error(
                draws === "direct"
                    ? `measureCrowd: draws was "direct", but the mesh switched to indirect draw arguments when its crowd size changed. ` +
                      `Babylon Lite 1.48.0 does this on the first count change and never switches back, so direct draws cannot be measured with a changing crowd.`
                    : `measureCrowd: draws was "indirect", but the mesh is not drawing from indirect arguments.`,
            );
        }
        if (frame >= WARMUP_FRAMES) total += ms;
    }
    return total / TIMED_FRAMES;
}
