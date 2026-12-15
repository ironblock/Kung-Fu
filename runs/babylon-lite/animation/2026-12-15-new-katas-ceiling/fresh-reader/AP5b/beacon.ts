import {
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    enablePropertyAnimationBlending,
    setAnimationWeight,
} from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

export function startBeacon(
    manager: AnimationManager,
    lamp: { intensity: number },
    periodSeconds: number,
): (strength: number) => void {
    // Group weight only has an effect once blending is enabled on the manager.
    enablePropertyAnimationBlending(manager);

    const clip = createPropertyAnimationClip("beacon", [
        {
            path: "intensity",
            interpolation: "linear",
            keys: [
                { time: 0, value: 0 },
                { time: 0.1, value: 1 },
                { time: 0.2, value: 0 },
                { time: periodSeconds, value: 0 },
            ],
        },
    ]);

    // Loops by default and starts playing at once; first write is at the next update.
    const group = createPropertyAnimationGroup(manager, lamp, clip, { loop: true });

    // With blending, a lone group of weight w writes value * w, so the peak is w.
    // Changing the weight leaves currentTime alone, so the rhythm is unchanged.
    return (strength: number) => {
        setAnimationWeight(group, strength);
    };
}
