import { MouseEvent, useEffect, useRef, useState } from 'react';
import { Alert, Box, Button, IconButton, Skeleton, useMediaQuery } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import PowerSettingsNewIcon from '@mui/icons-material/PowerSettingsNew';
import AlarmDismissal from './AlarmDismissal.tsx';
import AwayNotification from './AwayNotification.tsx';
import PageContainer from '../PageContainer.tsx';
import PageHeader from '@components/PageHeader.tsx';
import { SIDEBAR_WIDTH_PX } from '@components/pageFrame.ts';
import AnalyzeSleepPrompt from './AnalyzeSleepPrompt.tsx';
import AutopilotNotice from './AutopilotNotice.tsx';
import PrimingNotification from './PrimingNotification.tsx';
import Slider from './Slider.tsx';
import TapStepFeedback, { TapStepPulse } from './TapStepFeedback.tsx';
import WaterNotification from './WaterNotification.tsx';
import { useAppStore } from '@state/appStore.tsx';
import { useControlTempStore } from './controlTempStore.tsx';
import { usePowerToggle } from './usePowerToggle.ts';
import { useTargetTemperature } from './useTargetTemperature.ts';
import { TAP_STEP_IGNORED_SELECTOR, getTapStep } from './tapStep.ts';
import { useDeviceStatus } from '@api/deviceStatus';
import { useSettings } from '@api/settings.ts';

// The room the layout keeps free at the bottom of a phone screen for the navigation bar
const MOBILE_NAV_SPACE_PX = 88;

export default function ControlTempPage() {
  const { isError, isPending, refetch, data: deviceStatus } = useDeviceStatus();
  const setDeviceStatus = useControlTempStore(state => state.setDeviceStatus);
  const { data: settings } = useSettings();
  const { isUpdating, side } = useAppStore();
  const sideStatus = deviceStatus?.[side];
  // While a press is being sent, show what was asked for instead of waiting for the Pod's reply
  const requestedIsOn = useControlTempStore(state => state.deviceStatus?.[side]?.isOn);
  const isOn = (isUpdating ? requestedIsOn : undefined) ?? sideStatus?.isOn ?? false;

  const power = usePowerToggle(sideStatus !== undefined, refetch);
  // One instance for the page and the dial, so taps, keys and drags share a single pending send
  const targetTemperature = useTargetTemperature(refetch);
  const isPhone = useMediaQuery(useTheme().breakpoints.down('md'));
  const isInAwayMode = Boolean(settings?.[side]?.awayMode);
  // While the side is off the whole page beside the navigation is the button that turns it on
  const isTurnOnTarget = !isOn && !isPending && !isError && power.canToggle;
  // On a phone while the side is on, a tap on the left half of the screen steps the target down
  // and a tap on the right half steps it up
  const isTapStepTarget = isPhone && isOn && !isPending && !isError && !isUpdating && !isInAwayMode;
  const turnOn = () => { if (!power.disabled) power.setPower(true); };
  // The latest tap-to-step, shown briefly where it landed so each tap visibly registers
  const [tapPulse, setTapPulse] = useState<TapStepPulse | null>(null);
  const tapCount = useRef(0);

  // A press on the page turns an off side on (the dial included), or on a phone steps an on side's
  // target. Presses on the page's own buttons, links, fields and dialogs keep their own meaning.
  const handlePagePress = (event: MouseEvent<HTMLElement>) => {
    const pressed = event.target as HTMLElement;
    // A dialog opened from this page is drawn elsewhere in the document but still reports its presses here
    if (!event.currentTarget.contains(pressed)) return;
    if (isTurnOnTarget) {
      if (!pressed.closest('button, a')) turnOn();
      return;
    }
    if (isTapStepTarget && !pressed.closest(TAP_STEP_IGNORED_SELECTOR)) {
      const step = getTapStep(event.clientX, window.innerWidth);
      targetTemperature.stepTargetTemperature(step);
      tapCount.current += 1;
      setTapPulse({ id: tapCount.current, step, clientX: event.clientX, clientY: event.clientY });
    }
  };
  const isPressTarget = isTurnOnTarget || isTapStepTarget;

  useEffect(() => { refetch(); }, [side, refetch]);
  const hasPendingEdit = useControlTempStore(state => state.hasPendingEdit);
  // Polled state must not replace a temperature the user is still adjusting
  useEffect(() => {
    if (deviceStatus && !hasPendingEdit) setDeviceStatus(deviceStatus);
  }, [deviceStatus, hasPendingEdit, setDeviceStatus]);

  // One button for both directions, so it keeps focus through a toggle. Its state shows in
  // its weight, not its colour: filled while the side is on, plain while it is off.
  const powerButton = !isPending && !isError && power.canToggle && (
    <IconButton
      aria-label={ isOn ? 'Turn off' : 'Turn on' }
      disabled={ power.disabled }
      onClick={ (event) => {
        // The section's own press handler must not also run
        event.stopPropagation();
        power.setPower(!isOn);
      } }
      sx={ { color: isOn ? 'text.primary' : 'text.secondary', bgcolor: isOn ? 'action.selected' : 'transparent' } }
    >
      <PowerSettingsNewIcon sx={ { fontSize: 22 } }/>
    </IconButton>
  );

  return (
    <PageContainer
      containerProps={ { onClick: isPressTarget ? handlePagePress : undefined } }
      sx={ {
        gap: 2,
        // Quick repeated taps step the temperature, so they must not zoom the page or select text
        ...(isTapStepTarget && { touchAction: 'manipulation', userSelect: 'none', WebkitTapHighlightColor: 'transparent' }),
        // Above the layer that takes presses on the empty space around the page
        position: 'relative', zIndex: 1, cursor: isTurnOnTarget && !power.disabled ? 'pointer' : undefined,
        // On a phone the page fills the screen above the navigation bar, so the dial can sit in
        // the middle of it and the notices (the next alarm among them) at the bottom
        minHeight: { xs: `calc(100dvh - ${MOBILE_NAV_SPACE_PX}px - env(safe-area-inset-bottom))`, md: 0 },
      } }
    >
      <PageHeader title="Temperature">
        { /* On a phone the power button sits in line with the heading */ }
        <Box sx={ { display: { xs: 'flex', sm: 'none' } } }>{ powerButton }</Box>
      </PageHeader>
      <TapStepFeedback isActive={ isTapStepTarget } pulse={ tapPulse }/>
      { /* The space outside the page's column, up to the navigation, takes the same presses */ }
      { isPressTarget && (
        // A press on it reaches the page's own handler above, so it has none of its own
        <Box
          aria-hidden
          sx={ {
            position: 'fixed', inset: 0, left: { md: SIDEBAR_WIDTH_PX }, zIndex: -1,
            cursor: isTurnOnTarget && !power.disabled ? 'pointer' : 'default',
          } }
        />
      ) }
      <Box
        // Off a phone the dial is framed by an outline, with no fill or shadow of its own (a plain Box,
        // so no card styling from the theme reaches it). The power button turns the side on for the
        // keyboard and screen readers, so the page itself is not a button.
        sx={ {
          px: { xs: 0, sm: 3 }, py: { xs: 1.5, sm: 3 }, overflow: 'hidden', my: { xs: 'auto', md: 0 },
          bgcolor: 'transparent', boxShadow: 'none',
          border: { xs: 0, sm: '1px solid' }, borderColor: { sm: 'divider' }, borderRadius: { xs: 0, sm: '16px' },
          ...(isTurnOnTarget && {
            transition: 'border-color 120ms',
            '@media (hover: hover)': { '&:hover': { borderColor: 'text.secondary' } },
          }),
        } }>
        { /* On a wider screen it sits in the top right corner of the dial's frame */ }
        <Box sx={ { display: { xs: 'none', sm: 'flex' }, justifyContent: 'flex-end', mb: 0.5, minHeight: 44 } }>{ powerButton }</Box>
        { isPending ? (
          <Skeleton variant="circular" width={ 240 } height={ 240 } sx={ { mx: 'auto', my: 3 } }/>
        ) : isError ? (
          <Alert severity="error" sx={ { my: 3 } }>Unable to reach your Pod. Try connecting again.</Alert>
        ) : (
          <Box sx={ { display: 'flex', justifyContent: 'center', pt: 1 } }>
            <Slider
              isOn={ isOn }
              currentTargetTemp={ sideStatus?.targetTemperatureF ?? 55 }
              targetTemperature={ targetTemperature }
              currentTemperatureF={ sideStatus?.currentTemperatureF ?? 55 }
            />
          </Box>
        ) }
        { isError && (
          <Button fullWidth variant="contained" onClick={ () => refetch() } disabled={ isUpdating }>Reconnect</Button>
        ) }
        { !isPending && !isError && <AutopilotNotice/> }
      </Box>
      <AnalyzeSleepPrompt isOffered={ power.isAnalyzeOffered }/>
      <Box sx={ { display: 'flex', flexDirection: 'column', gap: 1.5 } }>
        { deviceStatus?.isPriming && <PrimingNotification/> }
        <AwayNotification settings={ settings }/>
        <WaterNotification/>
      </Box>
      <AlarmDismissal refetch={ refetch }/>
    </PageContainer>
  );
}
