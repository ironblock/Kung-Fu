import { setMeshVisible } from "@babylonjs/lite";
import type { EngineContext, Mesh, SceneContext, SceneNode } from "@babylonjs/lite";

/**
 * Frames to draw and throw away after things are shown or hidden. The first frame after such a change also
 * re-records the cached draw commands and redraws the shadow maps, which a normal frame does not do. GPU-culled
 * instances can ask for one more re-record during that frame, so the second one is thrown away too.
 */
const SETTLE_FRAMES = 2;

/**
 * For each thing, how many milliseconds longer a frame takes because that thing is drawn, while all the other
 * things are drawn. Things that are hidden when this is called are shown while it measures, and hidden again after.
 */
export async function costOfEach(
    _engine: EngineContext,
    _scene: SceneContext,
    things: Mesh[],
    time: () => Promise<number>,
): Promise<Map<string, number>> {
    const timeSettled = async (): Promise<number> => {
        for (let i = 0; i < SETTLE_FRAMES; i++) await time();
        return time();
    };

    const before = things.map((thing) => ({ thing, visible: isVisible(thing) }));
    const costs = new Map<string, number>();
    try {
        for (const thing of things) setOwnVisible(thing, true);
        const withAll = await timeSettled();
        for (const thing of things) {
            setOwnVisible(thing, false);
            costs.set(thing.name, withAll - (await timeSettled()));
            setOwnVisible(thing, true);
        }
    } finally {
        for (const { thing, visible } of before) setOwnVisible(thing, visible);
    }
    return costs;
}

function isVisible(node: SceneNode): boolean {
    return node.visible !== false;
}

/** Show or hide one node and leave everything below it as it is. `setMeshVisible` alone changes the children too. */
function setOwnVisible(node: SceneNode, visible: boolean): void {
    if (isVisible(node) === visible) return;
    const below: { node: SceneNode; visible: boolean }[] = [];
    const collect = (parent: SceneNode): void => {
        for (const child of parent.children) {
            below.push({ node: child, visible: isVisible(child) });
            collect(child);
        }
    };
    collect(node);
    setMeshVisible(node, visible);
    // Parents come before their children here, so each child's own value is the last one written.
    for (const entry of below) setMeshVisible(entry.node, entry.visible);
}
