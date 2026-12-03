import { useEffect, useRef } from "react";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";

/*
 * Motion building blocks. Every value here comes from one place so the whole product moves the same way.
 *  - EASE_OUT   strong ease-out for enter/exit       cubic-bezier(0.23, 1, 0.32, 1)
 *  - EASE_INOUT on-screen movement                    cubic-bezier(0.77, 0, 0.175, 1)
 *  - SPRING     layout moves, indicators, gestures    { type: "spring", duration: 0.5, bounce: 0.2 }
 */
export const EASE_OUT = [0.23, 1, 0.32, 1];
export const EASE_INOUT = [0.77, 0, 0.175, 1];
export const SPRING = { type: "spring", duration: 0.5, bounce: 0.2 };
export const SPRING_SNAPPY = { type: "spring", duration: 0.35, bounce: 0.1 };

export { AnimatePresence, motion, useReducedMotion };

/** Sliding active-tab indicator. Render inside the active item; items sharing `id` animate between each other. */
export const NavPill = ({ id, className = "nav-pill" }) => (
  <motion.span layoutId={id} className={`pill ${className}`} transition={SPRING_SNAPPY} aria-hidden="true" />
);

/** Centered modal with backdrop. Enter/exit: 250ms ease-out, scale 0.96 + fade. Closes on Escape and backdrop click. */
export const Modal = ({ open, onClose, children, labelledBy, className = "dialog" }) => {
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="dialog-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease: EASE_OUT }}
          onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            className={className}
            role="dialog"
            aria-modal="true"
            aria-labelledby={labelledBy}
            initial={{ opacity: 0, transform: reduce ? "none" : "scale(0.96)" }}
            animate={{ opacity: 1, transform: "scale(1)" }}
            exit={{ opacity: 0, transform: reduce ? "none" : "scale(0.96)" }}
            transition={{ duration: 0.25, ease: EASE_OUT }}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

/** Height collapse for accordions/expanding rows. 200ms ease-out (accordions are the sanctioned height animation). */
export const Collapse = ({ open, children, className }) => (
  <AnimatePresence initial={false}>
    {open && (
      <motion.div
        className={className}
        initial={{ height: 0, opacity: 0 }}
        animate={{ height: "auto", opacity: 1 }}
        exit={{ height: 0, opacity: 0 }}
        transition={{ duration: 0.2, ease: EASE_OUT }}
        style={{ overflow: "hidden" }}
      >
        {children}
      </motion.div>
    )}
  </AnimatePresence>
);

/**
 * Cursor-following highlight for `.spotlight` cards. Sets --mx/--my on the element itself (not a parent),
 * so only that element's pseudo-element repaints.
 */
export const onSpotlightMove = (e) => {
  const el = e.currentTarget;
  const r = el.getBoundingClientRect();
  el.style.setProperty("--mx", `${e.clientX - r.left}px`);
  el.style.setProperty("--my", `${e.clientY - r.top}px`);
};

/**
 * Decorative 3D tilt toward the pointer (marketing surfaces only). Spring-driven so it settles naturally
 * when the pointer leaves. Disabled for reduced motion and touch.
 */
export const TiltCard = ({ children, className, max = 8, ...rest }) => {
  const reduce = useReducedMotion();
  const ref = useRef(null);
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const sx = useSpring(px, SPRING);
  const sy = useSpring(py, SPRING);
  const rotateX = useTransform(sy, [0, 1], [max, -max]);
  const rotateY = useTransform(sx, [0, 1], [-max, max]);
  const transform = useTransform([rotateX, rotateY], ([x, y]) => `perspective(800px) rotateX(${x}deg) rotateY(${y}deg)`);

  const fine = typeof window !== "undefined" && window.matchMedia?.("(hover: hover) and (pointer: fine)").matches;
  const enabled = fine && !reduce;

  return (
    <motion.div
      ref={ref}
      className={className}
      style={enabled ? { transform } : undefined}
      onPointerMove={
        enabled
          ? (e) => {
              const r = ref.current.getBoundingClientRect();
              px.set((e.clientX - r.left) / r.width);
              py.set((e.clientY - r.top) / r.height);
            }
          : undefined
      }
      onPointerLeave={
        enabled
          ? () => {
              px.set(0.5);
              py.set(0.5);
            }
          : undefined
      }
      {...rest}
    >
      {children}
    </motion.div>
  );
};
