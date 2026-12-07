import { pauseAnimation, playAnimation, type AnimationGroup } from "@babylonjs/lite";

// Resume function for each group that is currently frozen. A second freeze of
// the same group returns the existing resume, so it cannot record the
// already-paused state and lose the "was playing" flag.
const pendingResumes = new WeakMap<AnimationGroup, () => void>();

/**
 * Freezes a playing clip at its current moment so nodes can be posed by hand.
 *
 * The clip is paused, not stopped. Its speedRatio, loopAnimation and weight are
 * left unchanged. This relies on a paused group no longer writing node
 * transforms.
 *
 * Returns resume(), which continues the clip from the frozen moment at its own
 * speed. If the clip was not playing when frozen, resume() leaves it paused.
 */
export function freezeForPosing(group: AnimationGroup): () => void {
  const existing = pendingResumes.get(group);
  if (existing) {
    return existing;
  }

  const wasPlaying = group.isPlaying;
  const frozenTime = group.currentTime;
  pauseAnimation(group);

  const resume = (): void => {
    // Ignore repeat calls, and calls from a freeze that has already been undone.
    if (pendingResumes.get(group) !== resume) {
      return;
    }
    pendingResumes.delete(group);
    if (!wasPlaying) {
      return;
    }
    group.currentTime = frozenTime;
    playAnimation(group);
  };

  pendingResumes.set(group, resume);
  return resume;
}
