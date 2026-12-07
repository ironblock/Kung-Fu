// Probe for notes/backward-door.json.
//
// NOT RUN. Written from animation-api.d.ts alone, on a machine where
// @babylonjs/lite is not installed, so the import names and the runtime
// behaviour below are unverified.
//
// Run it where @babylonjs/lite 1.39.0 is installed:
//     node notes/backward-door-probe.mjs
// It prints a trace of every 50 ms step for each case, then overwrites
// backward-door.json next to this file with the four values.

import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
    createAnimationManager,
    createPropertyAnimationClip,
    createPropertyAnimationGroup,
    goToFrame,
    playAnimation,
    updateAnimationManager,
} from "@babylonjs/lite";

const STEP_MS = 50;

// door.angle goes 0 -> 90 over 1 s. Keys are in seconds. No frameRate is passed,
// so the library default applies; the trace header prints it so it can be checked.
function makeClip() {
    return createPropertyAnimationClip("open", [
        {
            path: "angle",
            keys: [
                { time: 0, value: 0 },
                { time: 1, value: 90 },
            ],
            interpolation: "linear",
        },
    ]);
}

// Each case gets its own manager and door so the cases cannot affect each other.
// seek and play follow the setup in the question; steps counts 50 ms updates.
function trace(name, options, { seek = false, play = false, steps }) {
    const manager = createAnimationManager();
    const door = { angle: 90 };
    const clip = makeClip();
    const group = createPropertyAnimationGroup(manager, door, clip, options);
    if (seek) goToFrame(group, 60);
    if (play) playAnimation(group);

    const samples = [{ ms: 0, angle: door.angle, isPlaying: group.isPlaying, currentTime: group.currentTime }];
    for (let i = 1; i <= steps; i++) {
        updateAnimationManager(manager, STEP_MS);
        samples.push({ ms: i * STEP_MS, angle: door.angle, isPlaying: group.isPlaying, currentTime: group.currentTime });
    }
    return { name, clipDuration: clip.duration, clipFrameRate: clip.frameRate, samples };
}

const fresh = trace("fresh", { loop: false, speedRatio: -1 }, { steps: 10 });
const seeked = trace("seeked", { loop: false, speedRatio: -1 }, { seek: true, play: true, steps: 60 });
const looping = trace("looping", { loop: true, speedRatio: -1 }, { steps: 5 });

function sampleAt(run, ms) {
    const sample = run.samples.find((s) => s.ms === ms);
    if (!sample) throw new Error(`${run.name}: no sample at ${ms} ms`);
    return sample;
}

const result = {
    freshAngleAfterHalfSecond: sampleAt(fresh, 500).angle,
    seekedAngleAfterHalfSecond: sampleAt(seeked, 500).angle,
    seekedIsPlayingAfterThreeSeconds: sampleAt(seeked, 3000).isPlaying,
    loopingAngleAfterQuarterSecond: sampleAt(looping, 250).angle,
};

for (const run of [fresh, seeked, looping]) {
    console.log(`${run.name} (clip ${run.clipDuration} s at ${run.clipFrameRate} fps)`);
    for (const s of run.samples) {
        console.log(`  ${String(s.ms).padStart(5)} ms  angle=${s.angle}  isPlaying=${s.isPlaying}  currentTime=${s.currentTime}`);
    }
}

const outPath = join(dirname(fileURLToPath(import.meta.url)), "backward-door.json");
writeFileSync(outPath, JSON.stringify(result, null, 2) + "\n");
console.log(`wrote ${outPath}`);
console.log(JSON.stringify(result, null, 2));
