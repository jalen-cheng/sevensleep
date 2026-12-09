import { PropsWithChildren, createContext, useContext, useId } from 'react';
import { Box, ButtonBase, Card, CardContent, Collapse, Typography } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { useOpenSections } from './openSections.ts';

// `startsOpen` is for the one section a folding page opens with
type SectionProps = PropsWithChildren<{ title?: string; startsOpen?: boolean }>;

// A page whose sections fold down to their titles wraps them in this with `true`
export const FoldingSectionsContext = createContext(false);

const cardSx = { width: '100%', minWidth: 0, overflowWrap: 'anywhere', borderRadius: '18px', bgcolor: 'background.paper' };
const contentSx = { p: { xs: 2, sm: 2.5 }, '&:last-child': { pb: { xs: 2, sm: 2.5 } } };

// A group of settings under its name. On a page of folding sections it is a card that shows
// only its name until pressed (unless it starts open), and the page remembers which ones were
// opened and closed. Elsewhere, or
// without a name, the name is plain text above a card that is always open.
export default function Section({ title, startsOpen = false, children }: SectionProps) {
  const titleId = useId();
  const contentId = useId();
  const isFolding = useContext(FoldingSectionsContext) && title !== undefined;
  const { choices, toggle } = useOpenSections();

  if (!isFolding) {
    return (
      <Box component="section" aria-labelledby={ title ? titleId : undefined } sx={ { width: '100%', minWidth: 0 } }>
        { title && (
          <Box sx={ { display: 'flex', alignItems: 'center', minHeight: 32, mb: 1, px: 0.5 } }>
            <Typography id={ titleId } component="h2" variant="h6" sx={ { fontSize: 15 } }>{ title }</Typography>
          </Box>
        ) }
        <Card sx={ cardSx }>
          <CardContent sx={ contentSx }>{ children }</CardContent>
        </Card>
      </Box>
    );
  }

  const isOpen = choices[title] ?? startsOpen;
  return (
    <Card component="section" aria-labelledby={ titleId } sx={ cardSx }>
      <ButtonBase
        onClick={ () => toggle(title, startsOpen) }
        aria-expanded={ isOpen }
        aria-controls={ contentId }
        sx={ {
          width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5,
          px: { xs: 2, sm: 2.5 }, minHeight: 56, textAlign: 'left', transition: 'background-color 150ms ease',
          '@media (hover: hover)': { '&:hover': { bgcolor: 'action.hover' } },
          '&:focus-visible': { outline: '2px solid', outlineColor: 'text.primary', outlineOffset: -2 },
        } }
      >
        <Typography id={ titleId } component="h2" variant="h6" sx={ { fontSize: 15 } }>{ title }</Typography>
        <ExpandMoreIcon
          aria-hidden
          sx={ {
            fontSize: 20, p: '3px', boxSizing: 'content-box', borderRadius: '50%', bgcolor: 'action.hover',
            color: 'text.secondary', transition: 'transform 220ms cubic-bezier(0.2, 0.8, 0.2, 1)',
            transform: isOpen ? 'rotate(180deg)' : 'none',
          } }
        />
      </ButtonBase>
      <Collapse in={ isOpen } id={ contentId } unmountOnExit>
        { /* A hairline between the title and what it opens */ }
        <CardContent sx={ { ...contentSx, borderTop: '1px solid', borderColor: 'divider', pt: { xs: 2, sm: 2.25 } } }>
          { children }
        </CardContent>
      </Collapse>
    </Card>
  );
}
