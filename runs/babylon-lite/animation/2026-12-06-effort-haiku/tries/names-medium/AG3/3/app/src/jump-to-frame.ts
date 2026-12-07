import { goToFrame, playAnimation, type AnimationGroup } from "@babylonjs/lite";

export function jumpToFrame(group: AnimationGroup, frame: number): void {
    // Remember the playback settings so they can be restored if goToFrame
    // changes them. Its behaviour is not documented in the type declarations.
    const wasPlaying = group.isPlaying;
    const speedRatio = group.speedRatio;
    const loop = group.loopAnimation;

    // goToFrame is the library's frame-based seek; it works for both glTF
    // clips and property clips.
    goToFrame(group, frame);

    group.speedRatio = speedRatio;
    group.loopAnimation = loop;

    if (wasPlaying && !group.isPlaying) {
        playAnimation(group);
    }
}
