import { Box, Tab, Tabs } from '@mui/material';
import { useAppStore } from '@state/appStore.tsx';
import { getSegmentStyle } from '../../theme.ts';
import { LOWERCASE_DAYS } from './days.ts';
import { useScheduleStore } from './scheduleStore.tsx';
import { SHORT_DAY_NAMES, WEEK_ORDER } from './scheduleDays.ts';

// The week as a row of tabs, one per day. Opening a day shows that night's schedule; which days
// an edit is saved to is chosen when saving.
export default function DayPicker() {
  const { isUpdating } = useAppStore();
  const { selectedDayIndex, selectDay, hasEdits } = useScheduleStore();

  return (
    <Box sx={ { width: '100%' } }>
      <Tabs
        value={ selectedDayIndex }
        onChange={ (_event, dayIndex: number) => selectDay(dayIndex) }
        variant="fullWidth"
        aria-label="Day of the week"
        // A segmented control like the app's others: the open day sits on a raised pill that slides between days
        sx={ (theme) => ({
          minHeight: 40, p: '3px', borderRadius: '12px', bgcolor: getSegmentStyle(theme.palette.mode).track,
          '& .MuiTabs-indicator': {
            top: 3, bottom: 3, height: 'auto', borderRadius: '9px', zIndex: 0,
            bgcolor: getSegmentStyle(theme.palette.mode).thumb, boxShadow: getSegmentStyle(theme.palette.mode).thumbShadow,
            transition: 'left 240ms cubic-bezier(0.2, 0.8, 0.2, 1), width 240ms cubic-bezier(0.2, 0.8, 0.2, 1)',
          },
        }) }
      >
        { /* Shown Monday first; a day's index is still its place in the Sunday-first list the store uses */ }
        { WEEK_ORDER.map((day) => {
          const dayIndex = LOWERCASE_DAYS.indexOf(day);
          return (
            <Tab
              key={ day }
              value={ dayIndex }
              label={ SHORT_DAY_NAMES[day] }
              // Opening another day would throw away what is on screen, so it waits for Save or Discard
              disabled={ isUpdating || (hasEdits && dayIndex !== selectedDayIndex) }
              sx={ {
                minWidth: 0, minHeight: 36, px: 0, zIndex: 1, borderRadius: '10px', fontWeight: 500, letterSpacing: '0.02em',
                color: 'text.secondary', transition: 'color 150ms ease',
                '&.Mui-selected': { color: 'text.primary', fontWeight: 600 },
              } }
            />
          );
        }) }
      </Tabs>
    </Box>
  );
}
