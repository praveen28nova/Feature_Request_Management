export default function Field({ label, htmlFor, error, hint, counter, children }) {
  return (
    <div className={`field${error ? ' field-error' : ''}`}>
      <div className="field-top">
        <label className="field-label" htmlFor={htmlFor}>
          {label}
        </label>
        {counter ? <span className="field-counter">{counter}</span> : null}
      </div>
      {children}
      {error ? (
        <span className="field-message" role="alert">
          {error}
        </span>
      ) : hint ? (
        <span className="field-hint">{hint}</span>
      ) : null}
    </div>
  );
}
