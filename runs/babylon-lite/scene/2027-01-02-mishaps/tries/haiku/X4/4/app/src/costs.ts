import { setMeshVisible } from "@babylonjs/lite";
import type { EngineContext, Mesh, SceneContext, SceneNode } from "@babylonjs/lite";

/** The visibility of a node and its whole subtree, in pre-order (the node first). */
type Snapshot = { node: SceneNode; visible: boolean }[];

function snapshot(root: SceneNode): Snapshot {
    const out: Snapshot = [];
    const walk = (node: SceneNode): void => {
        // `undefined` and `true` both mean drawn in the renderer (it tests `=== false`).
        out.push({ node, visible: node.visible !== false });
        for (const child of node.children) walk(child);
    };
    walk(root);
    return out;
}

/**
 * Apply visibility to a snapshot's subtree. `setMeshVisible` cascades to all descendants,
 * so applying each node in pre-order leaves every node at its own requested value:
 * the root is set to `rootVisible` and each descendant is set to its saved value.
 * The root's value is overridden so that hiding the root does not hide its children.
 */
function apply(snap: Snapshot, rootVisible: boolean): void {
    for (let i = 0; i < snap.length; i++) {
        setMeshVisible(snap[i].node, i === 0 ? rootVisible : snap[i].visible);
    }
}

/**
 * For each thing, the extra milliseconds a frame takes because that thing is drawn,
 * with every other thing drawn as it is now. Keyed by `thing.name`.
 *
 * Each thing is hidden for one measured frame and then restored. Every thing keeps its
 * visibility (and that of its descendants) as it was before the call, even if `time()` throws.
 */
export async function costOfEach(
    engine: EngineContext,
    scene: SceneContext,
    things: Mesh[],
    time: () => Promise<number>,
): Promise<Map<string, number>> {
    const costs = new Map<string, number>();

    // Warm-up frame: the scene is in its current state, so the baseline is a steady-state frame.
    await time();
    const full = await time();

    for (const thing of things) {
        // A thing that is not drawn now contributes nothing to the frame time.
        if (thing.visible === false) {
            costs.set(thing.name, 0);
            continue;
        }

        const snap = snapshot(thing);
        try {
            apply(snap, false);
            // Hiding a thing invalidates cached render bundles, and the next frame re-records them.
            // Discard that frame so the measured frame is steady state.
            await time();
            const without = await time();
            costs.set(thing.name, full - without);
        } finally {
            apply(snap, snap[0].visible);
        }
    }

    return costs;
}
