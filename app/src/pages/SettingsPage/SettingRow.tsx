import { PropsWithChildren, ReactNode } from 'react';
import { Box, Typography } from '@mui/material';
import SettingLabel from './SettingLabel.tsx';

// Every dropdown on the page is this wide, so their right edges and arrows line up
export const CONTROL_WIDTH_PX = 148;

type SettingRowProps = PropsWithChildren<{
  label: ReactNode;
  // A sentence of explanation, shown from an "i" beside the label instead of taking a line
  info?: string;
  // A short state under the name, e.g. a status tag. One line, never a paragraph.
  caption?: ReactNode;
  // For a row of choices (a segmented control): the name sits above and the choices take the
  // full width under it, so neither is squeezed into a narrow column beside the other
  isStacked?: boolean;
}>;

// One setting: its name on the left and its control on the right, or with `isStacked` its name
// above a control as wide as the card. A name that does not fit beside its control wraps between
// words; on the narrowest phones the control moves to a line of its own, still at the right.
export default function SettingRow({ label, info, caption, isStacked = false, children }: SettingRowProps) {
  const name = (
    <Typography
      sx={ {
        fontSize: 14, fontWeight: 500, flex: isStacked ? undefined : '1 1 0',
        minWidth: 'min-content', overflowWrap: 'normal', textWrap: 'balance',
      } }
    >
      <SettingLabel label={ label } info={ info }/>
    </Typography>
  );
  // Under the name and as wide as the card, so a status never has to share the line with the control
  const captionLine = caption && (
    <Box sx={ { display: 'flex', alignItems: 'center', minWidth: 0, mt: isStacked ? 0.25 : -0.5 } }>{ caption }</Box>
  );

  if (isStacked) {
    return (
      <Box sx={ { display: 'flex', flexDirection: 'column', gap: 1, minWidth: 0 } }>
        <Box>{ name }{ captionLine }</Box>
        <Box
          sx={ {
            display: 'flex', minWidth: 0,
            // The choices share the width equally
            '& > .MuiToggleButtonGroup-root': { width: '100%' },
            '& .MuiToggleButton-root': { flex: 1, px: 1, whiteSpace: 'nowrap' },
          } }
        >
          { children }
        </Box>
      </Box>
    );
  }

  const row = (
    <Box
      sx={ {
        display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between',
        columnGap: 2, rowGap: 0.75, minHeight: 40,
      } }
    >
      { name }
      <Box sx={ { display: 'flex', alignItems: 'center', gap: 0.75, flexShrink: 0, ml: 'auto' } }>{ children }</Box>
    </Box>
  );
  return captionLine ? <Box>{ row }{ captionLine }</Box> : row;
}
