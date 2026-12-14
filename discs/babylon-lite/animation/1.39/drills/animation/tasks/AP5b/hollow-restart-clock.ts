// Written 2026-12-14 by a reviewer of AP5b's new case: a one-shot clip plays one flash, and its own clock in a task plays it again each period. Fails only the new case.
import { addAnimationTask, createAnimationTask, createPropertyAnimationClip, createPropertyAnimationGroup, goToFrame, playAnimation } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

// The library plays one flash; our own clock starts it again at the top of each period.
export function startBeacon(manager: AnimationManager, lamp: { intensity: number }, periodSeconds: number): (strength: number) => void {
    const flash = { level: 0 };
    const clip = createPropertyAnimationClip("flash", [
        { path: "level", keys: [{ time: 0, value: 0 }, { time: 0.1, value: 1 }, { time: 0.2, value: 0 }] },
    ]);
    const group = createPropertyAnimationGroup(manager, flash, clip, { loop: false });
    let phase = 0;
    let strength = 1;
    addAnimationTask(
        manager,
        createAnimationTask((_m, deltaMs) => {
            phase += deltaMs / 1000;
            if (phase >= periodSeconds) {
                phase -= periodSeconds;
                goToFrame(group, phase * (group.frameRate ?? 60));
                playAnimation(group);
            }
            lamp.intensity = flash.level * strength;
        })
    );
    return (next: number) => {
        strength = next;
    };
}
