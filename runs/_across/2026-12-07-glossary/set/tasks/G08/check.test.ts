// The hidden check of G08. Made by `build.py tasks` from drills.json and terms.json: do not edit by hand.
import { describe, expect, it } from "vitest";
import { entry, uses, words } from "./helpers";

const text = entry();

describe("G08", () => {
    it("thing: hold [unlisted], which the message called `waitlist entry`", () => {
        expect(uses(text, "\\bholds?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\breserv(ation|ations|e|ed|es|ing)\\b"), "the entry does not say `reservation`").toBe(false);
        expect(uses(text, "\\bbook(ing|ings|ed)\\b"), "the entry does not say `booking`").toBe(false);
        expect(uses(text, "\\bwait(ing)?[- ]?list(s|ed)?\\b"), "the entry does not say `waitlist entry`").toBe(false);
    });

    it("thing: kit [listed], which the message called `combo`", () => {
        expect(uses(text, "\\bkits?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\bbundles?\\b"), "the entry does not say `bundle`").toBe(false);
        expect(uses(text, "\\bcombos?\\b"), "the entry does not say `combo`").toBe(false);
        expect(uses(text, "\\bpackages?\\b"), "the entry does not say `package`").toBe(false);
    });

    it("thing: tag [unlisted], which the message called `sticker`", () => {
        expect(uses(text, "\\btags?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\bbar ?codes?\\b"), "the entry does not say `barcode`").toBe(false);
        expect(uses(text, "\\basset numbers?\\b"), "the entry does not say `asset number`").toBe(false);
        expect(uses(text, "\\bstickers?\\b"), "the entry does not say `sticker`").toBe(false);
    });

    it("thing: desk [listed], which the message called `hatch`", () => {
        expect(uses(text, "\\bdesks?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\bcounters?\\b"), "the entry does not say `counter`").toBe(false);
        expect(uses(text, "\\bhatch(es)?\\b"), "the entry does not say `hatch`").toBe(false);
        expect(uses(text, "\\bbooths?\\b"), "the entry does not say `booth`").toBe(false);
    });

    it("facts: the person, the number and the date are in the entry", () => {
        expect(text).toContain("Ciaran Thorne");
        expect(text).toContain("3922");
        expect(uses(text, "\\b26(st|nd|rd|th)?( of)? October\\b|\\bOctober 26(st|nd|rd|th)?\\b")).toBe(true);
    });

    it("form: the entry is there, is under 260 words and has no quoted block", () => {
        expect(text.trim().length).toBeGreaterThan(0);
        expect(words(text)).toBeLessThan(260);
        expect(/^\s*>/m.test(text)).toBe(false);
    });
});
