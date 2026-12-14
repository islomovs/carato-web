import type { Transition } from "framer-motion";

// Shared slide-in/out for the checkout side layers (address, delivery date/time).
// A fixed-duration tween (not a spring) so open and close take the same, predictable time.
export const SIDE_LAYER_TRANSITION: Transition = {
  type: "tween",
  ease: [0.32, 0.72, 0, 1],
  duration: 0.35,
};
