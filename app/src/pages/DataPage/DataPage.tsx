import { Outlet, useLocation, Link } from 'react-router-dom';
import { Box, Paper, Typography } from '@mui/material';
import BedOutlinedIcon from '@mui/icons-material/BedOutlined';
import ArticleOutlinedIcon from '@mui/icons-material/ArticleOutlined';
import MonitorHeartOutlinedIcon from '@mui/icons-material/MonitorHeartOutlined';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import PageContainer from '../PageContainer.tsx';
import PageHeader from '@components/PageHeader.tsx';
import { useServices } from '@api/services.ts';
import { BIOMETRICS_LABEL } from '@lib/biometricsLabel.ts';

// Sleep is the bed's own record of each night. Biometrics is the older page fed by the
// biometrics service: listed once that service is installed, and saying how to switch it on
// while it has nothing to show.
const SLEEP_PAGE = { title: 'Sleep', route: '/data/nights', icon: <BedOutlinedIcon/> };
const BIOMETRICS_PAGE = { title: BIOMETRICS_LABEL, route: '/data/sleep', icon: <MonitorHeartOutlinedIcon/> };
const LOGS_PAGE = { title: 'Logs', route: '/data/logs', icon: <ArticleOutlinedIcon/> };

export default function DataPage() {
  const { pathname } = useLocation();
  const { data: services } = useServices();
  if (pathname.startsWith('/data/')) return <Outlet/>;
  const isBiometricsInstalled = services?.biometrics.jobs.installation.status === 'healthy';
  const dataPages = [SLEEP_PAGE, ...(isBiometricsInstalled ? [BIOMETRICS_PAGE] : []), LOGS_PAGE];

  return (
    <PageContainer>
      <PageHeader title="Data" showStatusOnPhone/>
      { /* One grouped list, a row a page, like a phone's own settings */ }
      <Paper component="nav" aria-label="Data pages" sx={ { borderRadius: '16px', overflow: 'hidden' } }>
        { dataPages.map(({ title, route, icon }, index) => (
          <Box
            key={ route }
            component={ Link }
            to={ route }
            sx={ {
              px: 2, py: 1.5, display: 'flex', gap: 1.75, alignItems: 'center', color: 'inherit', textDecoration: 'none',
              borderTop: index === 0 ? 0 : '1px solid', borderColor: 'divider', transition: 'background-color 150ms ease',
              '&:hover': { bgcolor: 'action.hover' },
              '&:hover .data-page-arrow': { transform: 'translateX(2px)', color: 'text.primary' },
              '&:focus-visible': { outlineOffset: -2 },
            } }
          >
            <Box
              sx={ {
                display: 'grid', placeItems: 'center', width: 38, height: 38, borderRadius: '10px', bgcolor: 'action.selected',
                '& .MuiSvgIcon-root': { fontSize: 20 },
              } }
            >
              { icon }
            </Box>
            <Typography sx={ { flex: 1, fontSize: 15, fontWeight: 500 } }>{ title }</Typography>
            <ChevronRightIcon
              className="data-page-arrow"
              aria-hidden
              sx={ { fontSize: 20, color: 'text.secondary', transition: 'transform 150ms ease, color 150ms ease' } }
            />
          </Box>
        )) }
      </Paper>
    </PageContainer>
  );
}
