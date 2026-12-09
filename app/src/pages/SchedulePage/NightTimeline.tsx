/* eslint-disable react/no-multi-comp */
import { Box, Button, IconButton, Paper, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import CloseIcon from '@mui/icons-material/Close';
import AlarmIcon from '@mui/icons-material/Alarm';
import AlarmOffIcon from '@mui/icons-material/AlarmOff';
import moment from 'moment-timezone';
import { PropsWithChildren, useState } from 'react';
import { DailySchedule, Time } from '@api/schedulesSchema.ts';
import { useAppStore } from '@state/appStore.tsx';
import InfoTip from '@components/InfoTip.tsx';
import { useScheduleStore } from './scheduleStore.tsx';
import { widePressTarget } from '@lib/pressTarget.ts';
import { TemperatureSelect, TimeField } from './ScheduleFields.tsx';
import AlarmOptionsDialog from './AlarmOptionsDialog.tsx';
import { OFF_AFTER_ALARM_MINUTES, offTimeAfterAlarm } from '@api/automaticOffTime.ts';
import { getTemperatureColor } from '@lib/temperatureConversions.ts';
import { findChangeProblem, findNewChangeTime, isNightLengthValid, minutesBetween } from './scheduleValidation.ts';

const NEW_CHANGE_TEMPERATURE_F = 70;
// The line down the left of the night, and the dots on it
const RAIL_GUTTER_PX = 14;
// Buttons inside a row are smaller than the app's usual 44 px so a row fits a narrow phone
const ROW_BUTTON_PX = 32;
const MAIN_DOT_PX = 14;
const CHANGE_DOT_PX = 9;
// Every row's controls are this tall, and the dot sits level with their middle
const CONTROL_HEIGHT_PX = 40;
const HEADING_HEIGHT_PX = 22;

const rowButtonSx = { p: 0.25, minWidth: ROW_BUTTON_PX, minHeight: ROW_BUTTON_PX };

// Formats a saved HH:mm wall-clock time without parsing against today's date (immune to DST shifts)
const formatClockTime = (time: Time) => {
  const [hourText, minuteText] = time.split(':');
  const hour24 = Number(hourText);
  if (Number.isNaN(hour24) || minuteText === undefined) return time;
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 || 12;
  return `${hour12}:${minuteText} ${period}`;
};

type NightRowProps = PropsWithChildren<{
  // What the row is, e.g. "Bed on", in small capitals above its controls. Left out for the
  // temperature changes, which are plainly part of the night
  heading?: string;
  // A short note at the right of the heading, e.g. when the bed turns off
  headingNote?: string;
  // Something wrong with this row, shown under it
  error?: string;
  // The colour of this row's dot on the line down the left. No dot when left out.
  dotColor?: string;
  // The night's main events (bed on, wake) get a larger, hollow dot
  isMainEvent?: boolean;
}>;

// One step of the night: a dot on the line down the left, an optional heading, and its controls
// on a line of their own under it. The controls get the row's full width, so a time like
// "10:30 p.m." and the buttons beside it fit whole on a 360px phone.
const NightRow = ({ heading, headingNote, error, dotColor, isMainEvent, children }: NightRowProps) => {
  const dotSize = isMainEvent ? MAIN_DOT_PX : CHANGE_DOT_PX;
  const headingHeight = heading ? HEADING_HEIGHT_PX : 0;
  return (
    <Box sx={ { position: 'relative' } }>
      { dotColor && (
        <Box
          aria-hidden
          sx={ {
            // Centred on the line, level with the middle of the row's controls
            position: 'absolute', left: -RAIL_GUTTER_PX - dotSize / 2 + 1, top: headingHeight + CONTROL_HEIGHT_PX / 2 - dotSize / 2,
            width: dotSize, height: dotSize, borderRadius: '50%',
            bgcolor: isMainEvent ? 'background.paper' : dotColor, border: isMainEvent ? '2px solid' : 'none', borderColor: dotColor,
            boxShadow: (theme) => `0 0 0 3px ${theme.palette.background.paper}`,
          } }
        />
      ) }
      { heading && (
        <Box sx={ { display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 1, height: HEADING_HEIGHT_PX } }>
          <Typography
            component="h3"
            sx={ { fontSize: 11, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'text.secondary' } }
          >
            { heading }
          </Typography>
          { headingNote && (
            <Typography variant="caption" sx={ { color: 'text.secondary', whiteSpace: 'nowrap' } }>{ headingNote }</Typography>
          ) }
        </Box>
      ) }
      <Box sx={ { display: 'flex', alignItems: 'center', gap: 1, minHeight: CONTROL_HEIGHT_PX } }>{ children }</Box>
      { error && <Typography variant="caption" color="error" sx={ { display: 'block', mt: 0.25 } }>{ error }</Typography> }
    </Box>
  );
};

// One night, top to bottom in the order it happens: bedtime, temperature changes and wake-up,
// joined by a line down the left whose dots take the colour of each temperature. There is no
// off time to choose: the bed turns off OFF_AFTER_ALARM_MINUTES after wake-up, which the Wake
// heading notes. The wake-up time is the alarm's time; the button beside it says whether the
// alarm vibrates and opens everything else about it.
type NightTimelineProps = {
  // Saves the night being edited
  onSave: () => Promise<void>;
};

export default function NightTimeline({ onSave }: NightTimelineProps) {
  const { isUpdating } = useAppStore();
  const { selectedSchedule, updateSelectedSchedule, updateSelectedTemperatures } = useScheduleStore();
  const [areAlarmOptionsOpen, setAreAlarmOptionsOpen] = useState(false);
  if (!selectedSchedule) return null;

  const { power, alarm, temperatures } = selectedSchedule;
  const disabled = isUpdating || !power.enabled;
  const changes = Object.entries(temperatures)
    .sort(([timeA], [timeB]) => minutesBetween(power.on, timeA) - minutesBetween(power.on, timeB));

  const replaceChange = (oldTime: Time, newTime: Time, temperatureF: number) => {
    // Two changes cannot share a time; moving one onto another would silently delete it
    if (newTime !== oldTime && newTime in temperatures) return;
    const nextTemperatures = { ...temperatures };
    delete nextTemperatures[oldTime];
    nextTemperatures[newTime] = temperatureF;
    updateSelectedTemperatures(nextTemperatures);
  };

  const removeChange = (time: Time) => {
    const nextTemperatures = { ...temperatures };
    delete nextTemperatures[time];
    updateSelectedTemperatures(nextTemperatures);
  };

  // Where a new change would go, if the night has room for one
  const lastChangeTime = changes.length > 0 ? changes[changes.length - 1][0] : power.on;
  const newChangeTime = findNewChangeTime(lastChangeTime, power.on, alarm.time, Object.keys(temperatures));
  const addChange = () => {
    if (newChangeTime) updateSelectedTemperatures({ ...temperatures, [newChangeTime]: NEW_CHANGE_TEMPERATURE_F });
  };

  // Applies a change to the wake-up time or the alarm; the off time always follows the wake-up time
  const updateWakeUp = (alarmChanges: Partial<DailySchedule['alarm']>) => {
    const nextAlarm = { ...alarm, ...alarmChanges };
    updateSelectedSchedule({ alarm: alarmChanges, power: { off: offTimeAfterAlarm(nextAlarm.time) } });
  };

  const isNightValid = isNightLengthValid(power.on, alarm.time);

  // What to tell the user about a change whose time cannot be saved. The usual cause is the
  // wake time: the bed turns off soon after it, so a later change would never run.
  const describeChangeProblem = (time: Time) => {
    const problem = findChangeProblem(time, power.on, alarm.time);
    if (problem === undefined) return undefined;
    if (problem === 'notAfterBedOn') return 'Must be after Bed on';
    const wakeMoment = moment(alarm.time, 'HH:mm', true);
    // While the wake time is being typed, its own row carries the error
    if (!wakeMoment.isValid()) return 'Must be earlier than the wake time';
    return `Must be earlier than the ${wakeMoment.format('h:mm A')} wake time`;
  };

  return (
    <Paper sx={ { p: { xs: 2, sm: 2.5 }, width: '100%', borderRadius: '20px' } }>
      <Box
        sx={ {
          display: 'flex', flexDirection: 'column', gap: 1.25,
          // The line the dots sit on
          ml: 0.5, pl: `${RAIL_GUTTER_PX}px`, borderLeft: '2px solid', borderColor: 'divider',
        } }
      >
        <NightRow heading="Bed on" dotColor={ getTemperatureColor(power.onTemperature) } isMainEvent>
          <TimeField label="Bedtime" value={ power.on } onChange={ (on) => updateSelectedSchedule({ power: { on } }) } disabled={ disabled }/>
          <TemperatureSelect
            label="Bedtime temperature"
            value={ power.onTemperature }
            onChange={ (onTemperature) => updateSelectedSchedule({ power: { onTemperature } }) }
            disabled={ disabled }
          />
        </NightRow>

        { changes.map(([time, temperatureF], changeIndex) => (
          <NightRow
            // Keyed by position, so a row keeps focus while its time is typed
            key={ changeIndex }
            heading={ changeIndex === 0 ? 'Then' : undefined }
            dotColor={ getTemperatureColor(temperatureF) }
            error={ describeChangeProblem(time) }
          >
            <TimeField
              label="Change time"
              value={ time }
              onChange={ (newTime) => replaceChange(time, newTime, temperatureF) }
              disabled={ disabled }
              error={ describeChangeProblem(time) !== undefined }
            />
            <TemperatureSelect
              label="Change temperature"
              value={ temperatureF }
              onChange={ (newTemperatureF) => replaceChange(time, time, newTemperatureF) }
              disabled={ disabled }
            />
            <IconButton
              size="small"
              onClick={ () => removeChange(time) }
              disabled={ disabled }
              aria-label="Remove this change"
              sx={ { ...rowButtonSx, color: 'text.secondary', ...widePressTarget(4) } }
            >
              <CloseIcon sx={ { fontSize: 18 } }/>
            </IconButton>
          </NightRow>
        )) }

        <NightRow>
          <Button
            size="small"
            color="inherit"
            startIcon={ <AddIcon/> }
            onClick={ addChange }
            disabled={ disabled || !newChangeTime }
            // A dashed outline where the next change would go
            sx={ {
              flex: 1, minHeight: 36, justifyContent: 'flex-start', color: 'text.secondary',
              border: '1px dashed', borderColor: 'divider', borderRadius: '10px',
              '&:hover': { borderColor: 'text.disabled', bgcolor: 'action.hover' },
            } }
          >
            Add a change
          </Button>
        </NightRow>

        <NightRow
          heading="Wake"
          // There is no off time to choose, so it is said here instead
          headingNote={ `Bed off ${formatClockTime(power.off)}` }
          dotColor={ alarm.enabled ? 'warning.main' : 'text.disabled' }
          isMainEvent
          error={ isNightValid ? undefined : '1 to 23 hours after Bed on' }
        >
          <TimeField
            label="Wake-up time"
            value={ alarm.time }
            onChange={ (time) => updateWakeUp({ time }) }
            disabled={ disabled }
            error={ !isNightValid }
          />
          <Button
            size="small"
            variant="outlined"
            onClick={ () => setAreAlarmOptionsOpen(true) }
            disabled={ disabled }
            aria-label="Alarm options"
            startIcon={ alarm.enabled ? <AlarmIcon sx={ { color: 'warning.main' } }/> : <AlarmOffIcon/> }
            sx={ {
              whiteSpace: 'nowrap', flexShrink: 0, minHeight: CONTROL_HEIGHT_PX,
              color: alarm.enabled ? 'text.primary' : 'text.secondary',
            } }
          >
            { alarm.enabled ? 'Alarm on' : 'Alarm off' }
          </Button>
          <InfoTip text={ `The bed turns off ${OFF_AFTER_ALARM_MINUTES} minutes after you wake, so there is no off time to set.` }/>
        </NightRow>
      </Box>
      <AlarmOptionsDialog open={ areAlarmOptionsOpen } onClose={ () => setAreAlarmOptionsOpen(false) } onSave={ onSave }/>
    </Paper>
  );
}
