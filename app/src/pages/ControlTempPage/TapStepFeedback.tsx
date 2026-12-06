import { Box } from '@mui/material';
import { alpha, keyframes } from '@mui/material/styles';

// How long one tap's glow and its "−1" / "+1" last
const FEEDBACK_MS = 380;

// One registered tap: which way it stepped and where the finger was. `id` grows with every tap,
// so the same step twice in a row still starts its animation over.
export type TapStepPulse = { id: number; step: -1 | 1; clientX: number; clientY: number };

const edgeGlow = keyframes({ from: { opacity: 1 }, to: { opacity: 0 } });
const floatAway = keyframes({
  from: { opacity: 0.95, transform: 'translate(-50%, -50%)' },
  to: { opacity: 0, transform: 'translate(-50%, calc(-50% - 28px))' },
});

type TapStepFeedbackProps = {
  // Shows the faint "−" and "+" at the screen's edges, which say the halves can be tapped
  isActive: boolean;
  // The latest tap, if any
  pulse: TapStepPulse | null;
};

// Quiet signs for the phone's tap-to-step on the Temperature page. While it is available a faint
// "−" and "+" sit at the left and right edges. Each tap softly lights that edge and floats a
// "−1" or "+1" up from the finger, both gone in under half a second. Nothing here takes presses.
// With reduced motion (which turns every animation off) both are left out, as they would never fade.
export default function TapStepFeedback({ isActive, pulse }: TapStepFeedbackProps) {
  if (!isActive) return null;
  const isUp = pulse?.step === 1;
  return (
    <Box aria-hidden sx={ { position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0 } }>
      { (['−', '+'] as const).map((sign, index) => (
        <Box
          key={ sign }
          sx={ {
            position: 'absolute', top: '46%', [index === 0 ? 'left' : 'right']: 10,
            fontSize: 22, fontWeight: 300, lineHeight: 1, color: 'text.secondary', opacity: 0.28,
          } }
        >
          { sign }
        </Box>
      )) }
      { pulse && (
        <Box key={ pulse.id }>
          <Box
            sx={ (theme) => ({
              position: 'absolute', top: 0, bottom: 0, width: '45%', [isUp ? 'right' : 'left']: 0,
              background: `radial-gradient(ellipse 90% 55% at ${isUp ? '100%' : '0%'} 46%, `
                + `${alpha(theme.palette.text.primary, 0.09)}, transparent 70%)`,
              animation: `${edgeGlow} ${FEEDBACK_MS}ms ease-out forwards`,
              '@media (prefers-reduced-motion: reduce)': { display: 'none' },
            }) }
          />
          <Box
            sx={ {
              position: 'absolute', left: pulse.clientX, top: pulse.clientY,
              fontSize: 17, fontWeight: 600, letterSpacing: '-0.01em', color: 'text.primary',
              animation: `${floatAway} ${FEEDBACK_MS}ms cubic-bezier(0.2, 0.8, 0.2, 1) forwards`,
              '@media (prefers-reduced-motion: reduce)': { display: 'none' },
            } }
          >
            { isUp ? '+1' : '−1' }
          </Box>
        </Box>
      ) }
    </Box>
  );
}
