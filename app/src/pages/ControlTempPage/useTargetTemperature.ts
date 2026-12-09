import { useCallback, useEffect, useRef } from 'react';
import { postDeviceStatus } from '@api/deviceStatus.ts';
import { useAppStore } from '@state/appStore.tsx';
import { snapTemperature, stepTemperature } from '@lib/temperatureConversions.ts';
import { useTemperatureFormat } from '@lib/useTemperatureFormat.ts';
import { buildSidesPayload, getControlledSides } from '@lib/sides.ts';
import { useControlTempStore } from './controlTempStore.tsx';

// How long to wait after the last arrow-key press before sending, so a run of presses is one request
const COMMIT_DELAY_MS = 700;
// The Pod takes a moment to report a new target back
const STATUS_SETTLE_MS = 1_500;

const wait = (milliseconds: number) => new Promise(resolve => setTimeout(resolve, milliseconds));

// Edits the selected side's target temperature, and the other side's too when the sides are linked.
// Changes show on screen at once and are sent to the Pod separately, so the controls never
// lock up while a request is in flight. While an edit is pending, the page does not overwrite
// it with older values polled from the Pod (see `hasPendingEdit`).
// The page makes one of these and hands it to the dial, so taps on the page, arrow keys and
// drags all share one pending send and one debounce timer, and never race each other.
export function useTargetTemperature(refetch: () => Promise<unknown>) {
  const { side, linkSides } = useAppStore();
  const temperatureFormat = useTemperatureFormat();
  const setDeviceStatus = useControlTempStore(state => state.setDeviceStatus);
  const setHasPendingEdit = useControlTempStore(state => state.setHasPendingEdit);
  const commitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Counts edits, so a slow request can tell that a newer edit has replaced it
  const editCount = useRef(0);
  // Serializes temperature writes so an older request can never land after a newer one
  const isSending = useRef(false);
  const hasQueuedCommit = useRef(false);

  // Shows a new target on screen without sending it. Returns the value used, which is the
  // nearest one the display unit can show (a whole °F, or a whole level).
  const previewTargetTemperature = useCallback((temperatureF: number) => {
    // A drag or new preview supersedes any pending tap timer so it cannot fire mid-drag
    if (commitTimer.current) {
      clearTimeout(commitTimer.current);
      commitTimer.current = null;
    }
    const targetTemperatureF = snapTemperature(temperatureF, temperatureFormat);
    const currentTarget = useControlTempStore.getState().deviceStatus?.[side]?.targetTemperatureF;
    if (targetTemperatureF === currentTarget) return targetTemperatureF;
    editCount.current += 1;
    setHasPendingEdit(true);
    setDeviceStatus(buildSidesPayload(getControlledSides(side, linkSides), { targetTemperatureF }));
    return targetTemperatureF;
  }, [side, linkSides, temperatureFormat, setDeviceStatus, setHasPendingEdit]);

  // Sends the target shown on screen to the Pod, then reloads the Pod's state
  const commitTargetTemperature = useCallback(async () => {
    if (commitTimer.current) clearTimeout(commitTimer.current);
    commitTimer.current = null;
    if (isSending.current) {
      hasQueuedCommit.current = true;
      return;
    }
    isSending.current = true;
    try {
      let editCountAtCommit = editCount.current;
      do {
        hasQueuedCommit.current = false;
        const targetTemperatureF = useControlTempStore.getState().deviceStatus?.[side]?.targetTemperatureF;
        if (targetTemperatureF === undefined) return;
        editCountAtCommit = editCount.current;
        try {
          await postDeviceStatus(buildSidesPayload(getControlledSides(side, linkSides), { targetTemperatureF }));
        } catch (error) {
          console.error(error);
        }
      } while (hasQueuedCommit.current);
      await wait(STATUS_SETTLE_MS);
      // A newer edit is on screen and will send itself; reloading now would undo it
      if (editCount.current !== editCountAtCommit) return;
      // Reload before releasing the edit, so the screen never falls back to the old value in between
      await refetch();
      if (editCount.current === editCountAtCommit) setHasPendingEdit(false);
    } finally {
      isSending.current = false;
    }
  }, [side, linkSides, refetch, setHasPendingEdit]);

  // Moves the target by a number of display-unit steps and sends it once the presses stop
  const stepTargetTemperature = useCallback((steps: number) => {
    const currentTarget = useControlTempStore.getState().deviceStatus?.[side]?.targetTemperatureF;
    if (currentTarget === undefined) return;
    previewTargetTemperature(stepTemperature(currentTarget, steps, temperatureFormat));
    if (commitTimer.current) clearTimeout(commitTimer.current);
    commitTimer.current = setTimeout(() => void commitTargetTemperature(), COMMIT_DELAY_MS);
  }, [side, temperatureFormat, previewTargetTemperature, commitTargetTemperature]);

  // Switching side or leaving the page sends a waiting change right away instead of dropping it
  useEffect(() => () => {
    if (commitTimer.current) void commitTargetTemperature();
  }, [commitTargetTemperature]);

  return { previewTargetTemperature, commitTargetTemperature, stepTargetTemperature };
}

export type TargetTemperatureControls = ReturnType<typeof useTargetTemperature>;
