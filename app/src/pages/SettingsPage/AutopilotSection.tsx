import { DeepPartial } from 'ts-essentials';
import ArrowOutwardIcon from '@mui/icons-material/ArrowOutward';
import { Box, Button, MenuItem, Switch, TextField } from '@mui/material';
import _ from 'lodash';
import { Settings } from '@api/settingsSchema.ts';
import { MIN_NIGHTS_TO_CALIBRATE, useAutopilot } from '@api/autopilot.ts';
import StatusTag from '@components/StatusTag.tsx';
import { APPLE_HEALTH_GUIDE_URL } from '@lib/docsLinks.ts';
import { formatTemperature, getTemperatureOptions } from '@lib/temperatureConversions.ts';
import { useTemperatureFormat } from '@lib/useTemperatureFormat.ts';
import { useAppStore } from '@state/appStore.tsx';
import Section from './Section.tsx';
import SettingRow, { CONTROL_WIDTH_PX } from './SettingRow.tsx';
import SettingToggle from './SettingToggle.tsx';
import { describeCalibrationStatus } from './calibrationStatus.ts';

type AutopilotSectionProps = {
  settings?: Settings;
  updateSettings: (settings: DeepPartial<Settings>) => void;
};

const REFRESH_MS = 30_000;
// The choice that leaves the base to the bed as it is set, in a menu whose other values are temperatures
const AS_SET = 'asSet';

const AUTOPILOT_INFO = 'While you sleep, the temperature is the autopilot\'s: it moves the bed a few degrees around a base '
  + 'temperature, cooler early in the night and back up toward morning, one degree at a time, and the schedule\'s '
  + 'temperature changes wait until the night is over. Bed on, bed off, the warm-up and the alarm still follow the '
  + 'schedule. Set the temperature yourself at any time and it holds what you set and learns from it. It treats the bed '
  + 'as one sleeper\'s, so switching it on links the two sides. Experimental. Saved nights are under Data.';
const BASE_INFO = 'The temperature its changes are counted from. "As set" uses whatever the bed is set to when '
  + 'you fall asleep, whether that night\'s schedule or you set it. Pick a temperature and every night is counted from '
  + 'that instead.';
const CALIBRATE_INFO = 'The bed judges sleep by how still you lie. A watch or band knows better, so the bed compares its '
  + 'own nights with the tracker\'s and adjusts how it judges. An iPhone Shortcut sends each night from Apple Health '
  + '(Apple Watch, Whoop and Fitbit all write there): add it and tap it every week or so, as one run sends the last two '
  + `weeks. At least ${MIN_NIGHTS_TO_CALIBRATE} nights are recommended for the best fit. With or without a tracker, you can `
  + 'set your own times for a night under Data > Sleep.';

// The autopilot: its switch, the temperature it works from, and calibrating how it judges sleep
// against a worn tracker. Only on Pods with the sensors for it.
export default function AutopilotSection({ settings, updateSettings }: AutopilotSectionProps) {
  const { isUpdating } = useAppStore();
  const { data: autopilot } = useAutopilot(REFRESH_MS);
  const temperatureFormat = useTemperatureFormat();
  if (!settings || !autopilot?.available) return null;

  const baseTemperatureF = settings.autopilot.baseTemperatureF ?? undefined;
  const calibration = describeCalibrationStatus(autopilot.left.tracker, MIN_NIGHTS_TO_CALIBRATE);
  // A base saved in another unit may sit between the options, so it is added
  const baseOptions = _.sortBy(_.union(getTemperatureOptions(temperatureFormat), baseTemperatureF === undefined ? [] : [baseTemperatureF]));

  return (
    <Section title="Autopilot">
      <Box sx={ { display: 'flex', flexDirection: 'column', gap: 1.5 } }>
        <SettingToggle
          label="Adjust while I sleep"
          info={ AUTOPILOT_INFO }
          control={
            <Switch
              disabled={ isUpdating }
              checked={ settings.autopilot.enabled }
              onChange={ (event) => updateSettings({ autopilot: { enabled: event.target.checked } }) }
            />
          }
        />
        <SettingRow label="Base temperature" info={ BASE_INFO }>
          <TextField
            select
            size="small"
            disabled={ isUpdating }
            value={ baseTemperatureF ?? AS_SET }
            onChange={ (event) => updateSettings({
              autopilot: { baseTemperatureF: event.target.value === AS_SET ? null : Number(event.target.value) },
            }) }
            // A little narrower on a phone, so "Base temperature" stays on one line beside it
            sx={ { width: { xs: 124, sm: CONTROL_WIDTH_PX } } }
            slotProps={ { htmlInput: { 'aria-label': 'Autopilot base temperature' } } }
          >
            <MenuItem value={ AS_SET }>As set</MenuItem>
            { baseOptions.map(temperatureF => (
              <MenuItem key={ temperatureF } value={ temperatureF }>{ formatTemperature(temperatureF, temperatureFormat) }</MenuItem>
            )) }
          </TextField>
        </SettingRow>
        <SettingRow
          label="Sleep tracker"
          info={ CALIBRATE_INFO }
          caption={ <StatusTag tone={ calibration.tone } label={ calibration.label }/> }
        >
          <Button
            size="small"
            variant="outlined"
            component="a"
            href={ APPLE_HEALTH_GUIDE_URL }
            target="_blank"
            rel="noopener noreferrer"
            endIcon={ <ArrowOutwardIcon/> }
            sx={ { whiteSpace: 'nowrap' } }
          >
            Set up
          </Button>
        </SettingRow>
      </Box>
    </Section>
  );
}
