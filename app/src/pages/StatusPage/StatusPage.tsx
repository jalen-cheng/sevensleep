import moment from 'moment-timezone';
import { useServerStatus } from '@api/serverStatus.ts';
import {
  Box,
  CircularProgress,
  Typography,
} from '@mui/material';

import PageContainer from '../PageContainer.tsx';
import PageHeader from '@components/PageHeader.tsx';
import StatusRow from './StatusRow.tsx';
import DeviceInfo from './DeviceInfo.tsx';
import Section from '../SettingsPage/Section.tsx';
import ErrorBoundary from '@components/ErrorBoundary.tsx';
import { useSettings } from '@api/settings.ts';
import { useUpdateSettings } from '@lib/useUpdateSettings.ts';
import { ServerStatusKey, StatusInfo } from '@api/serverStatusSchema.ts';

// The Pod itself (what it is, its Wi-Fi, its software and updating it, restarting it) and the
// state of each of its services
export default function StatusPage() {
  const { data, isLoading, dataUpdatedAt } = useServerStatus(5_000);
  const { data: settings } = useSettings();
  const updateSettings = useUpdateSettings();
  const updatedAt = moment(dataUpdatedAt);
  const formatted = updatedAt.format('YYYY-MM-DD HH:mm:ss z');
  return (
    <PageContainer>
      <Box>
        <PageHeader title="Status"/>
        <Typography
          variant="caption"
          sx={ {
            color: 'text.secondary',
            display: 'block',
            mt: 1,
            fontVariantNumeric: 'tabular-nums',
            overflowWrap: 'anywhere'
          } }>
          Updated { formatted }
        </Typography>
      </Box>
      <ErrorBoundary componentName="Device info">
        <Section title="Pod">
          <DeviceInfo settings={ settings } updateSettings={ updateSettings }/>
        </Section>
      </ErrorBoundary>
      { isLoading && <CircularProgress size={ 24 } sx={ { mx: 'auto', my: 2 } }/> }

      {
        data && (
          <Box component="section" aria-labelledby="services-heading">
            <Typography id="services-heading" component="h2" variant="h6" sx={ { fontSize: 15, mb: 1, px: 0.5 } }>Services</Typography>
            { /* The services as one grouped card, a row each */ }
            <Box
              component="ul"
              aria-label="Service status"
              sx={ {
                listStyle: 'none', m: 0, p: 0, border: '1px solid', borderColor: 'divider', borderRadius: '16px',
                bgcolor: 'background.paper', overflow: 'hidden',
                '& > li': { px: { xs: 2, sm: 2.5 } }, '& > li:last-of-type': { borderBottom: 0 },
              } }
            >
              {
                // @ts-expect-error
                Object.keys(data).map((job: ServerStatusKey) => (
                  <StatusRow
                    key={ job }
                    job={ job }
                    statusInfo={ data[job] as StatusInfo }
                  />
                ))
              }
            </Box>
          </Box>
        )

      }

    </PageContainer>
  );
}
