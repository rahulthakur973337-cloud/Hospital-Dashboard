import { EASE_OUT, motion, useReducedMotion } from "../lib/motion";

/**
 * Success confirmation: the tile pops in, then the tick draws itself.
 * Rare, end-of-task moment (booking sent, message sent), so it's allowed a little delight.
 */
const SuccessCheck = ({ size = 84 }) => {
  const reduce = useReducedMotion();
  return (
    <motion.span
      className="success-check"
      style={{ width: size, height: size }}
      initial={{ opacity: 0, transform: reduce ? "none" : "scale(0.9)" }}
      animate={{ opacity: 1, transform: "scale(1)" }}
      transition={{ type: "spring", duration: 0.5, bounce: 0.3 }}
    >
      <svg viewBox="0 0 24 24" width={size * 0.45} height={size * 0.45} fill="none" aria-hidden="true">
        <motion.path
          d="M5 12.5l4.5 4.5L19 7.5"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: reduce ? 1 : 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.4, ease: EASE_OUT, delay: 0.2 }}
        />
      </svg>
    </motion.span>
  );
};

export default SuccessCheck;
