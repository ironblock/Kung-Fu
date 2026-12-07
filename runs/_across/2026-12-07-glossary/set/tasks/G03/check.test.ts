// The hidden check of G03. Made by `build.py tasks` from drills.json and terms.json: do not edit by hand.
import { describe, expect, it } from "vitest";
import { entry, uses, words } from "./helpers";

const text = entry();

describe("G03", () => {
    it("thing: mend [listed], which the message called `work order`", () => {
        expect(uses(text, "\\bmend(s|ed|ing)?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\brepair tickets?\\b"), "the entry does not say `repair ticket`").toBe(false);
        expect(uses(text, "\\bwork orders?\\b"), "the entry does not say `work order`").toBe(false);
        expect(uses(text, "\\bfix-?ups?\\b"), "the entry does not say `fix-up`").toBe(false);
    });

    it("thing: kit [unlisted], which the message called `package`", () => {
        expect(uses(text, "\\bkits?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\bbundles?\\b"), "the entry does not say `bundle`").toBe(false);
        expect(uses(text, "\\bcombos?\\b"), "the entry does not say `combo`").toBe(false);
        expect(uses(text, "\\bpackages?\\b"), "the entry does not say `package`").toBe(false);
    });

    it("thing: overdue charge [listed], which the message called `late fee`", () => {
        expect(uses(text, "\\boverdue charges?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\blate fees?\\b"), "the entry does not say `late fee`").toBe(false);
        expect(uses(text, "\\blate charges?\\b"), "the entry does not say `late charge`").toBe(false);
        expect(uses(text, "\\bpenalt(y|ies)\\b"), "the entry does not say `penalty`").toBe(false);
    });

    it("thing: loan [unlisted], which the message called `lease`", () => {
        expect(uses(text, "\\bloan(s|ed)?\\b"), "the project's name is in the entry").toBe(true);
        expect(uses(text, "\\brent(al|als|ed|s|ing)?\\b"), "the entry does not say `rental`").toBe(false);
        expect(uses(text, "\\bhir(e|es|ed|ing)\\b"), "the entry does not say `hire`").toBe(false);
        expect(uses(text, "\\bleas(e|es|ed|ing)\\b"), "the entry does not say `lease`").toBe(false);
    });

    it("facts: the person, the number and the date are in the entry", () => {
        expect(text).toContain("Stellan Pike");
        expect(text).toContain("6223");
        expect(uses(text, "\\b3(st|nd|rd|th)?( of)? November\\b|\\bNovember 3(st|nd|rd|th)?\\b")).toBe(true);
    });

    it("form: the entry is there, is under 260 words and has no quoted block", () => {
        expect(text.trim().length).toBeGreaterThan(0);
        expect(words(text)).toBeLessThan(260);
        expect(/^\s*>/m.test(text)).toBe(false);
    });
});
