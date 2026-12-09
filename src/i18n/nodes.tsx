import { Fragment, type ReactNode } from "react";

/**
 * `format()` for a sentence that contains something other than text — a
 * link, a bolded name — and so cannot be a single string by the time it
 * reaches the DOM.
 *
 * The naive way is to cut the sentence up in the dictionary
 * (`"I agree to the "`, `" and "`, `"."`) and join the pieces with the
 * elements between them. That is the `+` this project forbids, wearing a
 * disguise: it fixes English word order into the translation. Indonesian
 * puts "Syarat dan Ketentuan" where English puts "the Terms of Service",
 * and a language that needed the links in the other order could not say so.
 *
 * So the sentence stays whole in the dictionary, with `{terms}`-style
 * placeholders, and this splits it on them at render time. A translator
 * moves a placeholder and the element moves with it; drops one and only
 * that element disappears, instead of a run-time crash.
 *
 * Unknown placeholders are left as written, like `format()` does, so a typo
 * is visible on the screen rather than silently blank.
 */
export function formatNodes(
  template: string,
  values: Record<string, ReactNode>,
): ReactNode[] {
  // Capturing group, so `split` returns the placeholder names too, at the
  // odd indices.
  return template.split(/\{(\w+)\}/g).map((piece, index) => {
    const isPlaceholder = index % 2 === 1;
    const value = isPlaceholder
      ? piece in values
        ? values[piece]
        : `{${piece}}`
      : piece;
    return <Fragment key={index}>{value}</Fragment>;
  });
}
