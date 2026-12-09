import { ReactElement } from 'react';
import BarChartOutlinedIcon from '@mui/icons-material/BarChartOutlined';
import ThermostatOutlinedIcon from '@mui/icons-material/ThermostatOutlined';
import ScheduleOutlinedIcon from '@mui/icons-material/ScheduleOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import BarChartIcon from '@mui/icons-material/BarChart';
import ThermostatIcon from '@mui/icons-material/Thermostat';
import ScheduleIcon from '@mui/icons-material/WatchLater';
import SettingsIcon from '@mui/icons-material/Settings';

// `activeIcon` is the filled version, shown while the tab is open
type Page = { title: string; route: string; icon: ReactElement; activeIcon: ReactElement };

// The tabs. The Status page has none: it opens from the "Status" link (see StatusLink.tsx).
export const PAGES: Page[] = [
  { title: 'Temperature', route: '/temperature', icon: <ThermostatOutlinedIcon/>, activeIcon: <ThermostatIcon/> },
  { title: 'Schedules', route: '/schedules', icon: <ScheduleOutlinedIcon/>, activeIcon: <ScheduleIcon/> },
  { title: 'Data', route: '/data', icon: <BarChartOutlinedIcon/>, activeIcon: <BarChartIcon/> },
  { title: 'Settings', route: '/settings', icon: <SettingsOutlinedIcon/>, activeIcon: <SettingsIcon/> },
];

// The tab a path belongs to, or undefined for a page that has none
export const getPageForPath = (pathname: string): Page | undefined => {
  if (['/', '/left', '/right'].includes(pathname)) return PAGES[0];
  return PAGES.find(page => pathname === page.route || pathname.startsWith(`${page.route}/`));
};
