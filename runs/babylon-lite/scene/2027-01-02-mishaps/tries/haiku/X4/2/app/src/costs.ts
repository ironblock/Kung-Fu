import { setMeshVisible } from "@babylonjs/lite";
import type { EngineContext, Mesh, SceneContext, SceneNode } from "@babylonjs/lite";

/** `node` and all of its descendants, parents before children. */
function preorder(node: SceneNode, out: SceneNode[] = []): SceneNode[] {
    out.push(node);
    for (const child of node.children) preorder(child, out);
    return out;
}

/**
 * For each thing, the extra milliseconds a frame takes while that thing is drawn
 * (all frames drawn with the other things as they are), keyed by `name`.
 *
 * Each thing is hidden on its own: `setMeshVisible` would also hide its children, so
 * the children are put back to their own original flags afterwards. Every thing is
 * restored to its original `visible` flag before this returns.
 */
export async function costOfEach(
    engine: EngineContext, scene: SceneContext, things: Mesh[], time: () => Promise<number>,
): Promise<Map<string, number>> {
    // Rendering uses only each mesh's own flag, and `setMeshVisible` cascades one value
    // to the whole subtree. So `apply` sets the root, then sets each descendant back to
    // its own original flag. Parents go first, so each node's own value is the last one set.
    const roots = [...new Set(things)];
    const original = new Map<SceneNode, boolean | undefined>();
    for (const root of roots) {
        for (const node of preorder(root)) if (!original.has(node)) original.set(node, node.visible);
    }
    const wasVisible = (node: SceneNode) => original.get(node) !== false;
    const apply = (root: SceneNode, rootVisible: boolean) => {
        setMeshVisible(root, rootVisible);
        for (const node of preorder(root).slice(1)) setMeshVisible(node, wasVisible(node));
    };

    const costs = new Map<string, number>();

    // A visibility change bumps the global epoch, so the next frame re-records every
    // cached render bundle. That cost belongs to the change, not to the thing, so each
    // timed frame is preceded by one frame whose time is discarded.
    await time();
    const all = await time();

    for (const thing of roots) {
        // A thing that is not drawn to begin with costs nothing.
        if (!wasVisible(thing)) {
            costs.set(thing.name, 0);
            continue;
        }
        try {
            apply(thing, false);
            await time();
            const without = await time();
            costs.set(thing.name, all - without);
        } finally {
            apply(thing, wasVisible(thing));
        }
    }
    return costs;
}
