// The hidden check of G09. Made by `build.py tasks` from drills.json and terms.json: do not edit by hand.
import { describe, expect, it } from "vitest";
import { entry, uses, words } from "./helpers";

const text = entry();

describe("G09", () => {
    it("thing: loan [unlisted], which the message called `lease`", () => {
        expect(uses(text, "\\bloan(s|ed)?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\brent(al|als|ed|s|ing)?\\b"), "the entry does not say `rental`").toBe(false);
        expect(uses(text, "\\bhir(e|es|ed|ing)\\b"), "the entry does not say `hire`").toBe(false);
        expect(uses(text, "\\bleas(e|es|ed|ing)\\b"), "the entry does not say `lease`").toBe(false);
    });

    it("thing: steward [listed], which the message called `attendant`", () => {
        expect(uses(text, "\\bstewards?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\battendants?\\b"), "the entry does not say `attendant`").toBe(false);
        expect(uses(text, "\\bstaffers?\\b"), "the entry does not say `staffer`").toBe(false);
        expect(uses(text, "\\bclerks?\\b"), "the entry does not say `clerk`").toBe(false);
    });

    it("thing: due day [unlisted], which the message called `cutoff`", () => {
        expect(uses(text, "\\bdue days?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\bdeadlines?\\b"), "the entry does not say `deadline`").toBe(false);
        expect(uses(text, "\\breturn dates?\\b"), "the entry does not say `return date`").toBe(false);
        expect(uses(text, "\\bcut-?offs?\\b"), "the entry does not say `cutoff`").toBe(false);
    });

    it("thing: tag [listed], which the message called `barcode`", () => {
        expect(uses(text, "\\btags?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\bbar ?codes?\\b"), "the entry does not say `barcode`").toBe(false);
        expect(uses(text, "\\basset numbers?\\b"), "the entry does not say `asset number`").toBe(false);
        expect(uses(text, "\\bstickers?\\b"), "the entry does not say `sticker`").toBe(false);
    });

    it("facts: the person, the number and the date are in the entry", () => {
        expect(text).toContain("Emrys Harrow");
        expect(text).toContain("6924");
        expect(uses(text, "\\b21(st|nd|rd|th)?( of)? March\\b|\\bMarch 21(st|nd|rd|th)?\\b")).toBe(true);
    });

    it("form: the entry is there, is under 260 words and has no quoted block", () => {
        expect(text.trim().length).toBeGreaterThan(0);
        expect(words(text)).toBeLessThan(260);
        expect(/^\s*>/m.test(text)).toBe(false);
    });
});
