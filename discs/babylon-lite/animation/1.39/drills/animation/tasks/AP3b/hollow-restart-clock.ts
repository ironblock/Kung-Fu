// Written 2026-12-14 by a reviewer of AP3b's new case: a one-shot clip plays one bob, and its own clock in a task plays it again each second. Fails only the new case.
import type { AnimationManager } from "@babylonjs/lite";

// The library plays one bob; our own clock starts it again each second.
export function startHover(manager: AnimationManager, node: { position: { y: number } }): (strength: number) => void {
    const rest = node.position.y;
    const wave = { offset: 0 };
    const clip = createPropertyAnimationClip("bob", [
        { path: "offset", keys: [{ time: 0, value: 0 }, { time: 0.5, value: 0.5 }, { time: 1, value: 0 }] },
    ]);
    const group = createPropertyAnimationGroup(manager, wave, clip, { loop: false });
    let phase = 0;
    let strength = 1;
    addAnimationTask(
        manager,
        createAnimationTask((_m, deltaMs) => {
            phase += deltaMs / 1000;
            if (phase >= 1) {
                phase -= 1;
                goToFrame(group, phase * (group.frameRate ?? 60));
                playAnimation(group);
            }
            node.position.y = rest + strength * wave.offset;
        })
    );
    return (next: number) => {
        strength = next;
    };
}
