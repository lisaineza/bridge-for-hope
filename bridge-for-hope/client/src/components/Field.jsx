import { useId, cloneElement } from 'react';

// Renders a labelled control. Pass a child element for a select or textarea,
// or leave it out and the remaining props go to a plain input.
export default function Field({ label, hint, error, children, ...inputProps }) {
  const id = useId();
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(' ');

  const control = children
    ? cloneElement(children, { id, 'aria-describedby': describedBy || undefined })
    : <input id={id} aria-describedby={describedBy || undefined} {...inputProps} />;

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {control}
      {hint ? (
        <p className="hint" id={`${id}-hint`}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p className="field-error" id={`${id}-error`}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
