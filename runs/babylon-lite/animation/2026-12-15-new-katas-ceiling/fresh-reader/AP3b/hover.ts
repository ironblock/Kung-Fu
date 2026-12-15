import {
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    enablePropertyAnimationBlending,
    setAnimationWeight,
} from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

const AMPLITUDE = 0.5;

export function startHover(manager: AnimationManager, node: { position: { y: number } }): (strength: number) => void {
    const rest = node.position.y;

    // Weighted groups on one property are summed as value x weight, with no
    // original value mixed in. So a "rest" group at weight (1 - s) plus a "bob"
    // group at weight s gives rest + s * bob, whatever s is.
    enablePropertyAnimationBlending(manager);

    const restClip = createPropertyAnimationClip("hover-rest", [
        {
            path: "position.y",
            keys: [
                { time: 0, value: rest },
                { time: 1, value: rest },
            ],
        },
    ]);
    const bobClip = createPropertyAnimationClip("hover-bob", [
        {
            path: "position.y",
            keys: [
                { time: 0, value: rest },
                { time: 0.5, value: rest + AMPLITUDE },
                { time: 1, value: rest },
            ],
        },
    ]);

    const restGroup = createPropertyAnimationGroup(manager, node, restClip);
    const bobGroup = createPropertyAnimationGroup(manager, node, bobClip);

    const set = (strength: number): void => {
        const s = Number.isFinite(strength) ? Math.min(1, Math.max(0, strength)) : 0;
        setAnimationWeight(restGroup, 1 - s);
        setAnimationWeight(bobGroup, s);
    };
    set(1);
    return set;
}
