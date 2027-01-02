import { setMeshVisible } from "@babylonjs/lite";
import type { EngineContext, Mesh, SceneContext, SceneNode } from "@babylonjs/lite";

/** A node's `visible` field: `true`, `false`, or `undefined` (which also means visible). */
type Flag = boolean | undefined;

/**
 * Every node in the subtrees of `roots`, as one list with each node before its own descendants.
 * `setMeshVisible` cascades to children, so writing the nodes in this order leaves each node
 * with the value written for it last.
 */
function orderedSubtrees(roots: readonly SceneNode[]): SceneNode[] {
    const members = new Set<SceneNode>();
    const collect = (node: SceneNode): void => {
        if (members.has(node)) return;
        members.add(node);
        node.children.forEach(collect);
    };
    roots.forEach(collect);

    const isChild = new Set<SceneNode>();
    for (const node of members) for (const child of node.children) isChild.add(child);

    const ordered: SceneNode[] = [];
    const emitted = new Set<SceneNode>();
    const emit = (node: SceneNode): void => {
        if (emitted.has(node)) return;
        emitted.add(node);
        ordered.push(node);
        node.children.forEach(emit);
    };
    for (const node of members) if (!isChild.has(node)) emit(node);
    return ordered;
}

/** Writes each node's flag, parents first, so every node ends with the value given for it. */
function applyFlags(nodes: readonly SceneNode[], flagOf: (node: SceneNode) => Flag): void {
    for (const node of nodes) {
        // `setMeshVisible` assigns `undefined` unchanged, so an original `undefined` is restored exactly.
        setMeshVisible(node, flagOf(node) as boolean);
    }
}

/**
 * For each thing, the frame-time cost of drawing it while every other thing is drawn.
 *
 * Every frame is measured with all things drawn, except for the "without" frame, where the one
 * thing under test is hidden. The cost is `all - without`. A thing's subtree is treated as part of
 * it, since hiding a mesh hides its children too. Nodes that were hidden before stay hidden
 * outside the thing being measured. Every node's original `visible` value is restored in a
 * `finally`, even if `time()` throws.
 */
export async function costOfEach(
    engine: EngineContext,
    scene: SceneContext,
    things: Mesh[],
    time: () => Promise<number>,
): Promise<Map<string, number>> {
    const names = things.map((thing) => thing.name);
    if (new Set(names).size !== names.length) {
        throw new Error(`costOfEach: thing names must be unique, got ${JSON.stringify(names)}`);
    }
    const result = new Map<string, number>();
    if (things.length === 0) return result;

    const nodes = orderedSubtrees(things);
    const original = new Map<SceneNode, Flag>(nodes.map((node): [SceneNode, Flag] => [node, node.visible]));
    const thingSet = new Set<SceneNode>(things);

    // Flags with every thing drawn, except the nodes inside `hidden`'s subtree, which are hidden.
    const flagsWith = (hidden: Mesh | null): ((node: SceneNode) => Flag) => {
        const hiddenNodes = new Set<SceneNode>(hidden ? orderedSubtrees([hidden]) : []);
        return (node) => {
            if (hiddenNodes.has(node)) return false;
            if (thingSet.has(node)) return true;
            return original.get(node);
        };
    };

    try {
        applyFlags(nodes, flagsWith(null));
        const all = await time();
        for (const thing of things) {
            applyFlags(nodes, flagsWith(thing));
            const without = await time();
            result.set(thing.name, all - without);
        }
    } finally {
        applyFlags(nodes, (node) => original.get(node));
    }
    return result;
}
