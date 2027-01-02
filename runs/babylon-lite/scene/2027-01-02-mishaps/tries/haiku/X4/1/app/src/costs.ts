import { setMeshVisible } from "@babylonjs/lite";
import type { EngineContext, Mesh, SceneContext, SceneNode } from "@babylonjs/lite";

/**
 * Collect `root` and all of its descendants, parents before children.
 * Pre-order matters for restoring state, see `restoreVisibility`.
 */
function collectSubtree(root: SceneNode, out: SceneNode[], seen: Set<SceneNode>): void {
    if (seen.has(root)) return;
    seen.add(root);
    out.push(root);
    for (const child of root.children) collectSubtree(child, out, seen);
}

/** A node is drawn unless its flag is exactly `false` (`undefined` and `true` both mean drawn). */
function isDrawn(node: SceneNode): boolean {
    return node.visible !== false;
}

/**
 * Put every node back to the drawn/hidden state it had in `original`.
 *
 * `setMeshVisible` cascades to descendants, so restoring a node also overwrites its
 * subtree. Walking in pre-order (parents first) means that any later cascade only
 * touches nodes below the one just restored, and those are restored after it.
 */
function restoreVisibility(nodes: SceneNode[], original: Map<SceneNode, boolean>): void {
    for (const node of nodes) {
        const wanted = original.get(node)!;
        if (isDrawn(node) !== wanted) setMeshVisible(node, wanted);
    }
}

/**
 * For each thing, measure how much longer a frame takes because that thing is drawn,
 * with every other thing drawn too.
 *
 * Method: make every thing drawn, take one frame as the baseline. Then for each thing
 * in turn, hide it, take one frame, and show it again. The cost is baseline minus that
 * frame. Every node in the things' subtrees is restored to its original state afterwards,
 * even if `time()` throws.
 *
 * Caveats:
 * - Hiding a thing hides its descendants too (the visibility cascade), so a thing
 *   nested under another thing is measured together with its parent's subtree.
 * - `time()` is called exactly once per measurement, as requested. The first frame
 *   after a visibility change re-records cached render bundles, so each measured
 *   frame may include that one-off cost.
 * - Results are keyed by `name`; duplicate names overwrite each other.
 */
export async function costOfEach(
    engine: EngineContext,
    scene: SceneContext,
    things: Mesh[],
    time: () => Promise<number>,
): Promise<Map<string, number>> {
    void engine;
    void scene;

    const nodes: SceneNode[] = [];
    const seen = new Set<SceneNode>();
    for (const thing of things) collectSubtree(thing, nodes, seen);

    const original = new Map<SceneNode, boolean>();
    for (const node of nodes) original.set(node, isDrawn(node));

    const costs = new Map<string, number>();
    try {
        // Baseline: every thing drawn.
        for (const thing of things) setMeshVisible(thing, true);
        const withAll = await time();

        for (const thing of things) {
            setMeshVisible(thing, false);
            const withoutThing = await time();
            setMeshVisible(thing, true);
            costs.set(thing.name, withAll - withoutThing);
        }
    } finally {
        restoreVisibility(nodes, original);
    }

    return costs;
}
