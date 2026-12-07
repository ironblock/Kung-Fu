import {
  addAnimationTask,
  createAnimationTask,
  removeAnimationTask,
  setAnimationWeight,
  type AnimationGroup,
  type AnimationManager,
  type AnimationTask,
} from "@babylonjs/lite";

interface Handover {
  readonly manager: AnimationManager;
  readonly from: AnimationGroup;
  readonly to: AnimationGroup;
  readonly task: AnimationTask;
}

// The handover currently driving each group, if any. A group is in at most one.
const handovers = new Map<AnimationGroup, Handover>();

function forget(task: AnimationTask, groups: readonly AnimationGroup[]): void {
  for (const group of groups) {
    if (handovers.get(group)?.task === task) {
      handovers.delete(group);
    }
  }
}

/**
 * Passes a property from `from` to `to` over `durationMs`.
 *
 * Requires property blending on `manager` (enablePropertyAnimationBlending).
 * Both groups keep playing. The next frame shows `from` alone; the share of
 * `to` then grows linearly with the manager's frame time until it shows `to`
 * alone. The two weights always sum to 1.
 *
 * Calling again while a handover is running cancels the running one for the
 * groups involved. A group left out of the new handover is given weight 0.
 */
export function handOver(
  manager: AnimationManager,
  from: AnimationGroup,
  to: AnimationGroup,
  durationMs: number,
): void {
  if (from === to) {
    throw new Error("handOver: from and to must be different groups");
  }
  if (!Number.isFinite(durationMs) || durationMs < 0) {
    throw new Error("handOver: durationMs must be a finite number >= 0");
  }

  // Cancel any handover that already involves either group.
  const stale = new Set<Handover>();
  for (const group of [from, to]) {
    const previous = handovers.get(group);
    if (previous) stale.add(previous);
  }
  for (const previous of stale) {
    removeAnimationTask(previous.manager, previous.task);
    forget(previous.task, [previous.from, previous.to]);
    for (const group of [previous.from, previous.to]) {
      if (group !== from && group !== to) {
        setAnimationWeight(group, 0);
      }
    }
  }

  // Start from `from` alone, so the object is correct even before the next update.
  setAnimationWeight(from, 1);
  setAnimationWeight(to, 0);

  // elapsedMs < 0 means the handover has not yet seen its first update.
  // That first update counts as time zero, so it shows `from` alone.
  let elapsedMs = -1;

  const task = createAnimationTask((_manager, deltaMs, self) => {
    elapsedMs = elapsedMs < 0 ? 0 : elapsedMs + deltaMs;

    if (elapsedMs >= durationMs) {
      setAnimationWeight(from, 0);
      setAnimationWeight(to, 1);
      self.active = false; // skipped from now on; weights stay as set
      forget(self, [from, to]);
      return;
    }

    const share = elapsedMs / durationMs;
    setAnimationWeight(from, 1 - share);
    setAnimationWeight(to, share);
  });

  handovers.set(from, { manager, from, to, task });
  handovers.set(to, { manager, from, to, task });

  addAnimationTask(manager, task);

  // Run before the groups so this frame's blend uses this frame's weights.
  const tasks = manager.animations;
  const index = tasks.indexOf(task);
  if (index > 0) {
    tasks.splice(index, 1);
    tasks.unshift(task);
  }
}
