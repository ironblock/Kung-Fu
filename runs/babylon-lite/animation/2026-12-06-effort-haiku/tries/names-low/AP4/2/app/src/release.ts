import {
    getAnimationGroups,
    stopAnimation,
    type AnimationGroup,
    type AnimationManager,
    type AnimationPropertyRuntimeTrack,
    type TargetedAnimation,
} from "@babylonjs/lite";

/**
 * Resolves a dotted path (e.g. "position.x") against `target`.
 * Returns the owning object of the final segment and that segment's name,
 * or undefined if an intermediate object is missing.
 */
function resolveOwner(target: object, path: string): { owner: object; key: string } | undefined {
    const parts = path.split(".");
    const key = parts.pop();
    if (key === undefined || key === "") {
        return undefined;
    }
    let owner: unknown = target;
    for (const part of parts) {
        if (owner === null || typeof owner !== "object") {
            return undefined;
        }
        owner = (owner as Record<string, unknown>)[part];
    }
    if (owner === null || typeof owner !== "object") {
        return undefined;
    }
    return { owner, key };
}

function targetedAnimationMatches(ta: TargetedAnimation, target: object, path: string): boolean {
    return ta.target === target && ta.path === path;
}

function trackMatches(
    track: AnimationPropertyRuntimeTrack,
    target: object,
    path: string,
    resolved: { owner: object; key: string } | undefined
): boolean {
    const mixTarget = track.mixTarget();
    if (mixTarget === target && track.mixProperty === path) {
        return true;
    }
    return resolved !== undefined && mixTarget === resolved.owner && track.mixProperty === resolved.key;
}

function groupAnimatesProperty(
    group: AnimationGroup,
    target: object,
    path: string,
    resolved: { owner: object; key: string } | undefined
): boolean {
    if (group.targetedAnimations.some((ta) => targetedAnimationMatches(ta, target, path))) {
        return true;
    }
    const tracks = group._propertyMixer?.[0];
    if (tracks !== undefined && tracks.some((t) => trackMatches(t, target, path, resolved))) {
        return true;
    }
    return false;
}

/**
 * Stops every animation group on `manager` that writes the property at
 * `path` (dotted, relative to `target`) of `target`. Other groups are left alone.
 * After this returns, the manager no longer writes that property, so the
 * caller may set it directly.
 */
export function releaseProperty(manager: AnimationManager, target: object, path: string): void {
    const resolved = resolveOwner(target, path);
    // Snapshot first so stopping groups cannot disturb the iteration.
    const groups = [...getAnimationGroups(manager)];
    for (const group of groups) {
        if (groupAnimatesProperty(group, target, path, resolved)) {
            stopAnimation(group);
        }
    }
}
