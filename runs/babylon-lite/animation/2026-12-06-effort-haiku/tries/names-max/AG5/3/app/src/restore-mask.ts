import { AnimationGroupMaskMode, animationGroupMaskRetainsTarget } from "@babylonjs/lite";
import type { AnimationGroup, AnimationGroupMask } from "@babylonjs/lite";

type TargetedAnimation = AnimationGroup["targetedAnimations"][number];

// Same shape as the library's AnimatedNodeTarget, declared here so this file does not depend on that type being exported.
interface NodeTransformTarget {
    position: { set(x: number, y: number, z: number): void };
    rotationQuaternion: { set(x: number, y: number, z: number, w: number): void };
    scaling: { set(x: number, y: number, z: number): void };
}

// A node's rest transform, in the same fields as the library's NodeRest.
interface RestTransform {
    tx: number;
    ty: number;
    tz: number;
    rx: number;
    ry: number;
    rz: number;
    rw: number;
    sx: number;
    sy: number;
    sz: number;
}

/**
 * Applies `saved` as the mask of a glTF clip, so the clip moves only the nodes the mask lets through.
 * Nodes that the previous mask let through but this one drops go back to their rest pose instead of
 * keeping the last pose the clip gave them. Assumes the library reads `group.mask` as it evaluates.
 */
export function restoreMask(group: AnimationGroup, saved: AnimationGroupMask): void {
    const next = normalizeMask(saved);
    // With no mask, every node is let through.
    const previous = group.mask;

    // Look everything up before changing the group, so an error leaves it untouched.
    const dropped = new Map<NodeTransformTarget, number>();
    for (const anim of group.targetedAnimations) {
        const target = asNodeTransformTarget(anim.target);
        if (target === undefined || !isRetained(previous, anim) || isRetained(next, anim)) {
            continue;
        }
        if (anim.nodeIndex === undefined) {
            throw new Error(`restoreMask: a node animated by "${group.name}" has no node index`);
        }
        dropped.set(target, anim.nodeIndex);
    }

    const restores: [NodeTransformTarget, RestTransform][] = [];
    if (dropped.size > 0) {
        const restPoses = group._gltfMixer?.[1];
        if (restPoses === undefined) {
            throw new Error(`restoreMask: "${group.name}" has no glTF rest poses`);
        }
        for (const [target, nodeIndex] of dropped) {
            const rest = restPoses[nodeIndex];
            if (rest === undefined) {
                throw new Error(`restoreMask: no rest pose for node ${nodeIndex} of "${group.name}"`);
            }
            restores.push([target, rest]);
        }
    }

    group.mask = next;
    for (const [target, rest] of restores) {
        target.position.set(rest.tx, rest.ty, rest.tz);
        target.rotationQuaternion.set(rest.rx, rest.ry, rest.rz, rest.rw);
        target.scaling.set(rest.sx, rest.sy, rest.sz);
    }
}

// The saved object comes straight from JSON, so check it and copy it rather than trust it.
function normalizeMask(saved: AnimationGroupMask): AnimationGroupMask {
    const { mode, names, disabled } = saved;
    if (mode !== AnimationGroupMaskMode.Include && mode !== AnimationGroupMaskMode.Exclude) {
        throw new Error(`restoreMask: unknown mask mode ${String(mode)}`);
    }
    if (!Array.isArray(names) || !names.every((name) => typeof name === "string")) {
        throw new Error("restoreMask: mask names must be an array of strings");
    }
    if (typeof disabled !== "boolean") {
        throw new Error("restoreMask: mask.disabled must be a boolean");
    }
    return { mode, names: [...names], disabled };
}

// A disabled mask lets everything through. Unnamed targets are matched as the empty name.
function isRetained(mask: AnimationGroupMask | undefined, anim: TargetedAnimation): boolean {
    if (mask === undefined || mask.disabled) {
        return true;
    }
    return animationGroupMaskRetainsTarget(mask, anim.targetName ?? "");
}

// Only node transforms are returned to rest. Other targets (morph weights, pointers) are left alone.
function asNodeTransformTarget(target: object | undefined): NodeTransformTarget | undefined {
    const candidate = target as Partial<NodeTransformTarget> | undefined;
    if (
        candidate === undefined ||
        candidate.position === undefined ||
        candidate.rotationQuaternion === undefined ||
        candidate.scaling === undefined
    ) {
        return undefined;
    }
    return candidate as NodeTransformTarget;
}
