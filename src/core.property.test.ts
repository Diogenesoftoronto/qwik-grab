import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { buildCssText, createElementSelector, numberToCss } from "./core";
import type { SliderControl } from "./types";

const firstIdentChar = fc.constantFrom(
  ..."abcdefghijklmnopqrstuvwxyz".split(""),
);
const identChar = fc.constantFrom(
  ..."abcdefghijklmnopqrstuvwxyz0123456789_-".split(""),
);
const cssIdent = fc
  .tuple(firstIdentChar, fc.array(identChar, { minLength: 0, maxLength: 10 }))
  .map(([first, rest]) => `${first}${rest.join("")}`)
  .filter((value) => value !== "body" && value !== "html");

const simpleTag = fc.constantFrom("div", "section", "article", "button", "span");

describe("createElementSelector", () => {
  it("round-trips elements with ids through querySelector", () => {
    fc.assert(
      fc.property(simpleTag, cssIdent, (tag, id) => {
        document.body.innerHTML = `<main><${tag} id="${id}">target</${tag}></main>`;
        const element = document.getElementById(id);
        expect(element).not.toBeNull();

        const selector = createElementSelector(element as Element);

        expect(selector).toBe(`#${id}`);
        expect(document.querySelector(selector as string)).toBe(element);
      }),
    );
  });

  it("keeps selectors unique across repeated sibling tags", () => {
    fc.assert(
      fc.property(simpleTag, fc.integer({ min: 2, max: 8 }), fc.integer({ min: 0, max: 7 }), (tag, count, rawIndex) => {
        const index = rawIndex % count;
        document.body.innerHTML = `<main>${Array.from({ length: count }, (_, itemIndex) => `<${tag} class="item">item ${itemIndex}</${tag}>`).join("")}</main>`;
        const elements = Array.from(document.querySelectorAll(`main > ${tag}`));
        const element = elements[index];

        const selector = createElementSelector(element);

        expect(selector).toContain(":nth-of-type(");
        expect(document.querySelector(selector as string)).toBe(element);
      }),
    );
  });
});

describe("slider CSS generation", () => {
  const controlArbitrary = fc.record<SliderControl>({
    id: cssIdent,
    label: cssIdent,
    property: fc.constantFrom("opacity", "padding", "margin", "border-radius", "rotate"),
    min: fc.integer({ min: -50, max: 0 }),
    max: fc.integer({ min: 1, max: 100 }),
    step: fc.option(fc.integer({ min: 1, max: 10 }), { nil: undefined }),
    unit: fc.option(fc.constantFrom("px", "deg", "rem"), { nil: undefined }),
    defaultValue: fc.integer({ min: -10, max: 10 }),
  });

  it("omits declarations for controls at their default values", () => {
    fc.assert(
      fc.property(fc.uniqueArray(controlArbitrary, { minLength: 1, maxLength: 8, selector: (control) => control.id }), cssIdent, (controls, className) => {
        const values = Object.fromEntries(controls.map((control) => [control.id, control.defaultValue]));

        const cssText = buildCssText(`.${className}`, controls, values);

        expect(cssText).toBe(`.${className} {\n  /* no slider changes */\n}`);
      }),
    );
  });

  it("emits exactly the controls whose values changed", () => {
    fc.assert(
      fc.property(
        fc.uniqueArray(controlArbitrary, { minLength: 1, maxLength: 8, selector: (control) => control.id }),
        cssIdent,
        fc.integer({ min: 1, max: 20 }),
        (controls, className, delta) => {
          const values = Object.fromEntries(
            controls.map((control, index) => [
              control.id,
              index % 2 === 0 ? control.defaultValue + delta : control.defaultValue,
            ]),
          );
          const changedControls = controls.filter((_, index) => index % 2 === 0);

          const cssText = buildCssText(`.${className}`, controls, values);

          for (const control of changedControls) {
            expect(cssText).toContain(`  ${control.property}: ${numberToCss(control, values[control.id])};`);
          }
          expect(cssText.split("\n").filter((line) => line.trim().endsWith(";"))).toHaveLength(changedControls.length);
        },
      ),
    );
  });
});
