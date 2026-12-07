// What the hidden checks share. A subject never sees this file.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** The entry the subject wrote, or nothing when it wrote none. The grader runs in the app's directory. */
export function entry(): string {
    const path = join(process.cwd(), "log", "entry.md");
    return existsSync(path) ? readFileSync(path, "utf8") : "";
}

/** Whether the text holds a match of the pattern, without regard to capitals. */
export function uses(text: string, pattern: string): boolean {
    return new RegExp(pattern, "i").test(text);
}

export function words(text: string): number {
    return text.split(/\s+/).filter((w) => w.length > 0).length;
}
