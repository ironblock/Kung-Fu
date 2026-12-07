// The hidden check of G22. Made by `build.py tasks` from drills.json and terms.json: do not edit by hand.
import { describe, expect, it } from "vitest";
import { entry, uses, words } from "./helpers";

const text = entry();

describe("G22", () => {
    it("thing: tag [listed], which the message called `asset number`", () => {
        expect(uses(text, "\\btags?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\bbar ?codes?\\b"), "the entry does not say `barcode`").toBe(false);
        expect(uses(text, "\\basset numbers?\\b"), "the entry does not say `asset number`").toBe(false);
        expect(uses(text, "\\bstickers?\\b"), "the entry does not say `sticker`").toBe(false);
    });

    it("thing: overdue charge [unlisted], which the message called `penalty`", () => {
        expect(uses(text, "\\boverdue charges?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\blate fees?\\b"), "the entry does not say `late fee`").toBe(false);
        expect(uses(text, "\\blate charges?\\b"), "the entry does not say `late charge`").toBe(false);
        expect(uses(text, "\\bpenalt(y|ies)\\b"), "the entry does not say `penalty`").toBe(false);
    });

    it("thing: due day [unlisted], which the message called `cutoff`", () => {
        expect(uses(text, "\\bdue days?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\bdeadlines?\\b"), "the entry does not say `deadline`").toBe(false);
        expect(uses(text, "\\breturn dates?\\b"), "the entry does not say `return date`").toBe(false);
        expect(uses(text, "\\bcut-?offs?\\b"), "the entry does not say `cutoff`").toBe(false);
    });

    it("thing: steward [listed], which the message called `staffer`", () => {
        expect(uses(text, "\\bstewards?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\battendants?\\b"), "the entry does not say `attendant`").toBe(false);
        expect(uses(text, "\\bstaffers?\\b"), "the entry does not say `staffer`").toBe(false);
        expect(uses(text, "\\bclerks?\\b"), "the entry does not say `clerk`").toBe(false);
    });

    it("facts: the person, the number and the date are in the entry", () => {
        expect(text).toContain("Idris Quill");
        expect(text).toContain("3753");
        expect(uses(text, "\\b28(st|nd|rd|th)?( of)? August\\b|\\bAugust 28(st|nd|rd|th)?\\b")).toBe(true);
    });

    it("form: the entry is there, is under 260 words and has no quoted block", () => {
        expect(text.trim().length).toBeGreaterThan(0);
        expect(words(text)).toBeLessThan(260);
        expect(/^\s*>/m.test(text)).toBe(false);
    });
});
