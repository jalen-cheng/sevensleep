// Tap-to-step on the Temperature page (phones only, while the bed is on): a tap on the left half
// of the screen lowers the target one step, a tap on the right half raises it one step.
// Kept free of runtime imports so tests/tapStep.test.mjs can load it directly.

// Presses on these keep their own meaning and never step the temperature: controls, links,
// fields, anything inside a dialog, and the dial itself (it is dragged instead)
export const TAP_STEP_IGNORED_SELECTOR = [
  'button', 'a', 'input', 'select', 'textarea', 'label',
  '[role="button"]', '[role="dialog"]', '[role="presentation"]', '[role="slider"]',
].join(', ');

// The step a tap at `clientX` makes on a screen `viewportWidth` wide: -1 on the left half, +1 on the right
export const getTapStep = (clientX: number, viewportWidth: number): -1 | 1 => (clientX < viewportWidth / 2 ? -1 : 1);
