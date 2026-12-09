// Run with Node 24: node --test tests/tapStep.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TAP_STEP_IGNORED_SELECTOR, getTapStep } from '../app/src/pages/ControlTempPage/tapStep.ts';

test('a tap on the left half steps down and on the right half steps up', () => {
  assert.equal(getTapStep(0, 390), -1);
  assert.equal(getTapStep(194, 390), -1);
  assert.equal(getTapStep(195, 390), 1);
  assert.equal(getTapStep(389, 390), 1);
});

test('controls, dialogs and the dial never step the temperature', () => {
  for (const selector of ['button', 'a', 'input', '[role="dialog"]', '[role="slider"]']) {
    assert.ok(TAP_STEP_IGNORED_SELECTOR.split(', ').includes(selector), selector);
  }
});
