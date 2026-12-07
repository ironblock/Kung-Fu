// The hidden check of G19. Made by `build.py tasks` from drills.json and terms.json: do not edit by hand.
import { describe, expect, it } from "vitest";
import { entry, uses, words } from "./helpers";

const text = entry();

describe("G19", () => {
    it("thing: hold [listed], which the message called `reservation`", () => {
        expect(uses(text, "\\bholds?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\breserv(ation|ations|e|ed|es|ing)\\b"), "the entry does not say `reservation`").toBe(false);
        expect(uses(text, "\\bbook(ing|ings|ed)\\b"), "the entry does not say `booking`").toBe(false);
        expect(uses(text, "\\bwait(ing)?[- ]?list(s|ed)?\\b"), "the entry does not say `waitlist entry`").toBe(false);
    });

    it("thing: desk [unlisted], which the message called `booth`", () => {
        expect(uses(text, "\\bdesks?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\bcounters?\\b"), "the entry does not say `counter`").toBe(false);
        expect(uses(text, "\\bhatch(es)?\\b"), "the entry does not say `hatch`").toBe(false);
        expect(uses(text, "\\bbooths?\\b"), "the entry does not say `booth`").toBe(false);
    });

    it("thing: due day [listed], which the message called `return date`", () => {
        expect(uses(text, "\\bdue days?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\bdeadlines?\\b"), "the entry does not say `deadline`").toBe(false);
        expect(uses(text, "\\breturn dates?\\b"), "the entry does not say `return date`").toBe(false);
        expect(uses(text, "\\bcut-?offs?\\b"), "the entry does not say `cutoff`").toBe(false);
    });

    it("thing: kit [unlisted], which the message called `package`", () => {
        expect(uses(text, "\\bkits?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\bbundles?\\b"), "the entry does not say `bundle`").toBe(false);
        expect(uses(text, "\\bcombos?\\b"), "the entry does not say `combo`").toBe(false);
        expect(uses(text, "\\bpackages?\\b"), "the entry does not say `package`").toBe(false);
    });

    it("facts: the person, the number and the date are in the entry", () => {
        expect(text).toContain("Keziah Marsh");
        expect(text).toContain("3443");
        expect(uses(text, "\\b18(st|nd|rd|th)?( of)? February\\b|\\bFebruary 18(st|nd|rd|th)?\\b")).toBe(true);
    });

    it("form: the entry is there, is under 260 words and has no quoted block", () => {
        expect(text.trim().length).toBeGreaterThan(0);
        expect(words(text)).toBeLessThan(260);
        expect(/^\s*>/m.test(text)).toBe(false);
    });
});
