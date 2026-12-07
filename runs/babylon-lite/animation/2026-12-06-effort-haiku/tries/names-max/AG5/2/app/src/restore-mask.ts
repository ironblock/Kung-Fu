import {
    AnimationGroupMaskMode,
    animationGroupMaskRetainsTarget,
    createAnimationGroupMask,
    type AnimationGroup,
    type AnimationGroupMask,
} from "@babylonjs/lite";

type AnimatedTarget = AnimationGroup["targetedAnimations"][number];
type RestPose = NonNullable<AnimationGroup["_gltfMixer"]>[1][number];

// The setters an animated node target exposes (see AnimatedNodeTarget in the library types).
interface TransformWriter {
    readonly position?: { set(x: number, y: number, z: number): void };
    readonly rotationQuaternion?: { set(x: number, y: number, z: number, w: number): void };
    readonly scaling?: { set(x: number, y: number, z: number): void };
}

/**
 * Applies a saved mask to a glTF clip. Nodes the mask lets through are animated by the
 * clip. Other nodes the clip targets are put back in their rest pose now, because the
 * clip will not write them and would otherwise keep whatever pose they last had.
 */
export function restoreMask(group: AnimationGroup, saved: AnimationGroupMask): void {
    const mask = copyMask(saved);

    // A disabled mask restricts nothing, so the group gets no mask at all.
    group.mask = mask.disabled ? undefined : mask;

    for (const target of group.targetedAnimations) {
        if (!retainsTarget(mask, target.targetName)) {
            restoreRestPose(group, target);
        }
    }
}

// Checks the saved JSON and returns a fresh mask that shares no objects with it.
function copyMask(saved: AnimationGroupMask): AnimationGroupMask {
    if (
        saved.mode !== AnimationGroupMaskMode.Include &&
        saved.mode !== AnimationGroupMaskMode.Exclude
    ) {
        throw new TypeError(`restoreMask: unknown mask mode ${String(saved.mode)}`);
    }
    if (!Array.isArray(saved.names) || !saved.names.every((name) => typeof name === "string")) {
        throw new TypeError("restoreMask: names must be an array of strings");
    }
    if (typeof saved.disabled !== "boolean") {
        throw new TypeError("restoreMask: disabled must be a boolean");
    }
    const mask = createAnimationGroupMask([...saved.names], saved.mode);
    // createAnimationGroupMask has no `disabled` parameter, so it is set here.
    mask.disabled = saved.disabled;
    return mask;
}

function retainsTarget(mask: AnimationGroupMask, name: string | undefined): boolean {
    if (mask.disabled) {
        return true;
    }
    if (name === undefined) {
        // An unnamed node cannot be listed, so only an exclude mask lets it through.
        return mask.mode === AnimationGroupMaskMode.Exclude;
    }
    return animationGroupMaskRetainsTarget(mask, name);
}

// Writes the clip's glTF rest transform back onto a target the mask drops.
// The rest transforms are only reachable through the clip's private _gltfMixer tuple.
// If that tuple is missing, nothing is reset (this assumes the clip has not been evaluated yet).
function restoreRestPose(group: AnimationGroup, target: AnimatedTarget): void {
    const nodeIndex = target.nodeIndex;
    const rest: RestPose | undefined =
        nodeIndex === undefined ? undefined : group._gltfMixer?.[1][nodeIndex];
    const writer = target.target as TransformWriter | undefined;
    if (rest === undefined || writer === undefined) {
        return;
    }
    writer.position?.set(rest.tx, rest.ty, rest.tz);
    writer.rotationQuaternion?.set(rest.rx, rest.ry, rest.rz, rest.rw);
    writer.scaling?.set(rest.sx, rest.sy, rest.sz);
}
