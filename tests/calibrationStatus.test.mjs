// Run with Node 24: node --test tests/calibrationStatus.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { describeCalibrationStatus } from '../app/src/pages/SettingsPage/calibrationStatus.ts';

test('calibration status reads as one short line', () => {
  assert.deepEqual(describeCalibrationStatus(undefined, 7), { tone: 'neutral', label: 'Not set up · needs 7 nights' });
  assert.deepEqual(describeCalibrationStatus({ nights: 3, isTuned: false }, 7), { tone: 'neutral', label: '3 of 7 nights received' });
  assert.deepEqual(describeCalibrationStatus({ nights: 9, isTuned: false }, 7), { tone: 'good', label: 'Standard settings fit · 9 nights' });
  assert.deepEqual(
    describeCalibrationStatus({ nights: 8, isTuned: true, source: 'Apple Health' }, 7),
    { tone: 'good', label: 'Fitted to Apple Health · 8 nights' },
  );
});
