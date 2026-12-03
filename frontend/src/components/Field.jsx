import { useId } from "react";

/** Label + control + optional hint. Pass `as="select"` or `as="textarea"` for other controls. */
const Field = ({ label, hint, as: Control = "input", className = "", children, ...props }) => {
  const id = useId();
  return (
    <div className={`field ${className}`}>
      <label htmlFor={id}>{label}</label>
      <Control id={id} {...props}>
        {children}
      </Control>
      {hint && <p className="field-hint">{hint}</p>}
    </div>
  );
};

export default Field;
