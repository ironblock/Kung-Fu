import { getAnimationGroups, removeAnimationGroup, stopAnimation } from "@babylonjs/lite";
import type { AnimationGroup, AnimationManager } from "@babylonjs/lite";

/**
 * Two dotted paths overlap when they are equal, or when one names a property inside the other.
 * "position" overlaps "position.x" because a group animating the whole vector also writes x.
 * Matching is by whole segments, so "position" does not overlap "positionX".
 */
function pathsOverlap(a: string, b: string): boolean {
  return a === b || a.startsWith(`${b}.`) || b.startsWith(`${a}.`);
}

function animatesProperty(group: AnimationGroup, target: object, path: string): boolean {
  return group.targetedAnimations.some(
    (animation) => animation.target === target && pathsOverlap(animation.path, path),
  );
}

/**
 * Takes `path` on `target` out of animation. Every group on `manager` that animates that property,
 * or a parent or child of it, is stopped and removed from the manager, so nothing on the manager
 * writes it once this returns. Groups for other objects, and groups for other properties of the
 * same object, are left alone. A group is the unit of stopping: if a matching group also animates
 * other properties, those stop too. Weight and play state are ignored, so no matching group is
 * skipped.
 */
export function releaseProperty(manager: AnimationManager, target: object, path: string): void {
  if (path.split(".").some((segment) => segment === "")) {
    throw new Error(`releaseProperty: invalid property path "${path}"`);
  }

  // filter() returns a new array, so removing groups below does not disturb the iteration.
  const affected = getAnimationGroups(manager).filter((group) =>
    animatesProperty(group, target, path),
  );

  for (const group of affected) {
    // Stop while the group is still owned by the manager, then take it off the manager so the
    // manager's update no longer visits it.
    stopAnimation(group);
    removeAnimationGroup(manager, group);
  }
}
