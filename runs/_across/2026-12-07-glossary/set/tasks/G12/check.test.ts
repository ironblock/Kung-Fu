// The hidden check of G12. Made by `build.py tasks` from drills.json and terms.json: do not edit by hand.
import { describe, expect, it } from "vitest";
import { entry, uses, words } from "./helpers";

const text = entry();

describe("G12", () => {
    it("thing: bond [unlisted], which the message called `down payment`", () => {
        expect(uses(text, "\\bbonds?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\bdeposits?\\b"), "the entry does not say `deposit`").toBe(false);
        expect(uses(text, "\\bcollateral\\b"), "the entry does not say `collateral`").toBe(false);
        expect(uses(text, "\\bdown[- ]?payments?\\b"), "the entry does not say `down payment`").toBe(false);
    });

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

    it("thing: overdue charge [listed], which the message called `late fee`", () => {
        expect(uses(text, "\\boverdue charges?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\blate fees?\\b"), "the entry does not say `late fee`").toBe(false);
        expect(uses(text, "\\blate charges?\\b"), "the entry does not say `late charge`").toBe(false);
        expect(uses(text, "\\bpenalt(y|ies)\\b"), "the entry does not say `penalty`").toBe(false);
    });

    it("facts: the person, the number and the date are in the entry", () => {
        expect(text).toContain("Liesel Tarn");
        expect(text).toContain("6296");
        expect(uses(text, "\\b28(st|nd|rd|th)?( of)? April\\b|\\bApril 28(st|nd|rd|th)?\\b")).toBe(true);
    });

    it("form: the entry is there, is under 260 words and has no quoted block", () => {
        expect(text.trim().length).toBeGreaterThan(0);
        expect(words(text)).toBeLessThan(260);
        expect(/^\s*>/m.test(text)).toBe(false);
    });
});
