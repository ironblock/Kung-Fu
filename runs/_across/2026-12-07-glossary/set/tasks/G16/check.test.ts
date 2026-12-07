// The hidden check of G16. Made by `build.py tasks` from drills.json and terms.json: do not edit by hand.
import { describe, expect, it } from "vitest";
import { entry, uses, words } from "./helpers";

const text = entry();

describe("G16", () => {
    it("thing: due day [listed], which the message called `return date`", () => {
        expect(uses(text, "\\bdue days?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\bdeadlines?\\b"), "the entry does not say `deadline`").toBe(false);
        expect(uses(text, "\\breturn dates?\\b"), "the entry does not say `return date`").toBe(false);
        expect(uses(text, "\\bcut-?offs?\\b"), "the entry does not say `cutoff`").toBe(false);
    });

    it("thing: mend [unlisted], which the message called `fix-up`", () => {
        expect(uses(text, "\\bmend(s|ed|ing)?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\brepair tickets?\\b"), "the entry does not say `repair ticket`").toBe(false);
        expect(uses(text, "\\bwork orders?\\b"), "the entry does not say `work order`").toBe(false);
        expect(uses(text, "\\bfix-?ups?\\b"), "the entry does not say `fix-up`").toBe(false);
    });

    it("thing: desk [listed], which the message called `counter`", () => {
        expect(uses(text, "\\bdesks?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\bcounters?\\b"), "the entry does not say `counter`").toBe(false);
        expect(uses(text, "\\bhatch(es)?\\b"), "the entry does not say `hatch`").toBe(false);
        expect(uses(text, "\\bbooths?\\b"), "the entry does not say `booth`").toBe(false);
    });

    it("thing: overdue charge [unlisted], which the message called `penalty`", () => {
        expect(uses(text, "\\boverdue charges?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\blate fees?\\b"), "the entry does not say `late fee`").toBe(false);
        expect(uses(text, "\\blate charges?\\b"), "the entry does not say `late charge`").toBe(false);
        expect(uses(text, "\\bpenalt(y|ies)\\b"), "the entry does not say `penalty`").toBe(false);
    });

    it("facts: the person, the number and the date are in the entry", () => {
        expect(text).toContain("Anselm Rowan");
        expect(text).toContain("7601");
        expect(uses(text, "\\b26(st|nd|rd|th)?( of)? May\\b|\\bMay 26(st|nd|rd|th)?\\b")).toBe(true);
    });

    it("form: the entry is there, is under 260 words and has no quoted block", () => {
        expect(text.trim().length).toBeGreaterThan(0);
        expect(words(text)).toBeLessThan(260);
        expect(/^\s*>/m.test(text)).toBe(false);
    });
});
