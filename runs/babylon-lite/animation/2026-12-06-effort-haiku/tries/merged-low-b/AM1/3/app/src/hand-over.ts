import {
  addAnimationTask,
  createAnimationTask,
  removeAnimationTask,
} from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager, AnimationTask } from "@babylonjs/lite";

/** A running hand-over; the same record is stored under both of its groups. */
interface HandOverRecord {
  readonly manager: AnimationManager;
  readonly from: AnimationGroup;
  readonly to: AnimationGroup;
  readonly task: AnimationTask;
}

const activeHandOvers = new WeakMap<AnimationGroup, HandOverRecord>();

function clamp01(value: number): number {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
}

/**
 * Ends any hand-over that involves `group`. The partner group that is not
 * part of the new hand-over is set to weight 0 so the shares keep adding up.
 */
function cancelHandOver(group: AnimationGroup, keep: ReadonlySet<AnimationGroup>): void {
  const record = activeHandOvers.get(group);
  if (!record) {
    return;
  }
  activeHandOvers.delete(record.from);
  activeHandOvers.delete(record.to);
  removeAnimationTask(record.manager, record.task);
  const partner = record.from === group ? record.to : record.from;
  if (!keep.has(partner)) {
    partner.weight = 0;
  }
}

/**
 * Passes the object animated by `from` over to `to` during `durationMs`.
 *
 * Both groups must be on `manager`, with property blending enabled. Weights are
 * set right away, so a group created just before this call never shows at full
 * weight alongside `from`. A hand-over reversed before it ends starts from the
 * share that is shown at that moment.
 */
export function handOver(
  manager: AnimationManager,
  from: AnimationGroup,
  to: AnimationGroup,
  durationMs: number,
): void {
  const keep: ReadonlySet<AnimationGroup> = new Set([from, to]);

  // Share of `to` now showing. `from` is the group currently visible, so its
  // weight is its share; `to` takes whatever is left of the whole.
  const startShare = clamp01(1 - from.weight);

  cancelHandOver(from, keep);
  cancelHandOver(to, keep);

  from.weight = 1 - startShare;
  to.weight = startShare;

  if (!(durationMs > 0)) {
    from.weight = 0;
    to.weight = 1;
    return;
  }

  // Time that has passed before the current update. The share is read before
  // the update's own delta is added, so the first frame after this call shows
  // `from` alone.
  let elapsedMs = 0;
  const record: HandOverRecord = {
    manager,
    from,
    to,
    task: createAnimationTask((_manager, deltaMs) => {
      const progress = Math.min(elapsedMs / durationMs, 1);
      const share = startShare + (1 - startShare) * progress;
      from.weight = 1 - share;
      to.weight = share;

      if (progress >= 1) {
        from.weight = 0;
        to.weight = 1;
        if (activeHandOvers.get(from) === record) {
          activeHandOvers.delete(from);
        }
        if (activeHandOvers.get(to) === record) {
          activeHandOvers.delete(to);
        }
        removeAnimationTask(manager, record.task);
        return;
      }

      if (Number.isFinite(deltaMs) && deltaMs > 0) {
        elapsedMs += deltaMs;
      }
    }),
  };

  activeHandOvers.set(from, record);
  activeHandOvers.set(to, record);
  addAnimationTask(manager, record.task);

  // Run before the groups, so each frame's writes already use that frame's
  // shares. The manager keeps its tasks in `animations`, in run order.
  const tasks = manager.animations;
  const index = tasks.indexOf(record.task);
  if (index > 0) {
    tasks.splice(index, 1);
    tasks.unshift(record.task);
  }
}
