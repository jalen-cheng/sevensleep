// Where calibrating against a sleep tracker stands, as a few words and a tone for a status tag.
// Kept free of runtime imports so tests/calibrationStatus.test.mjs can load it directly.

type CalibrationTracker = { nights: number; isTuned: boolean; source?: string } | null | undefined;
type CalibrationStatus = { tone: 'good' | 'neutral'; label: string };

// `minNights` is how many nights the bed wants before it fits its sleep rules to a tracker
export const describeCalibrationStatus = (tracker: CalibrationTracker, minNights: number): CalibrationStatus => {
  const nights = tracker?.nights ?? 0;
  const nightsLabel = `${nights} ${nights === 1 ? 'night' : 'nights'}`;
  if (tracker?.isTuned) return { tone: 'good', label: `Fitted to ${tracker.source ?? 'your tracker'} · ${nightsLabel}` };
  if (nights >= minNights) return { tone: 'good', label: `Standard settings fit · ${nightsLabel}` };
  if (nights === 0) return { tone: 'neutral', label: `Not set up · needs ${minNights} nights` };
  return { tone: 'neutral', label: `${nights} of ${minNights} nights received` };
};
