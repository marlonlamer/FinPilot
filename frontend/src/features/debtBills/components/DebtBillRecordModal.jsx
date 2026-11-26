import { useEffect, useState } from "react";

export default function DebtBillRecordModal({
  title,
  fields,
  initialValues,
  onCancel,
  onSubmit,
  submitting,
  error,
  submitLabel = "Save",
}) {
  const [values, setValues] = useState(initialValues || {});

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !submitting) onCancel();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onCancel, submitting]);

  const updateValue = (name, value) => {
    setValues((current) => ({ ...current, [name]: value }));
  };

  return (
    <div
      className="modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting) onCancel();
      }}
    >
      <div className="modal dbb-record-modal" role="dialog" aria-modal="true" aria-labelledby="dbb-modal-title">
        <div className="modal-header dbb-record-modal-header">
          <h2 id="dbb-modal-title">{title}</h2>
          <button type="button" className="dbb-modal-close" onClick={onCancel} disabled={submitting} aria-label="Close dialog">
            ×
          </button>
        </div>

        <form
          className="dbb-record-form"
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit(values);
          }}
        >
          <div className="dbb-record-fields">
            {fields.map((field) => (
              <label className={`dbb-record-field${field.type === "textarea" ? " dbb-record-field-wide" : ""}`} key={field.name}>
                <span>{field.label}{field.required ? " *" : ""}</span>
                {field.type === "select" ? (
                  <select
                    name={field.name}
                    value={values[field.name] ?? ""}
                    required={field.required}
                    onChange={(event) => updateValue(field.name, event.target.value)}
                  >
                    {field.options.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                ) : field.type === "textarea" ? (
                  <textarea
                    name={field.name}
                    value={values[field.name] ?? ""}
                    required={field.required}
                    rows={3}
                    onChange={(event) => updateValue(field.name, event.target.value)}
                  />
                ) : field.type === "checkbox" ? (
                  <input
                    className="dbb-record-checkbox"
                    name={field.name}
                    type="checkbox"
                    checked={Boolean(values[field.name])}
                    onChange={(event) => updateValue(field.name, event.target.checked)}
                  />
                ) : (
                  <input
                    name={field.name}
                    type={field.type || "text"}
                    value={values[field.name] ?? ""}
                    required={field.required}
                    min={field.min}
                    max={field.max}
                    step={field.step}
                    onChange={(event) => updateValue(field.name, event.target.value)}
                  />
                )}
              </label>
            ))}
          </div>
          {error ? <div className="dbb-form-error" role="alert">{error}</div> : null}
          <div className="dbb-record-actions">
            <button type="button" className="dbb-btn dbb-btn-secondary" onClick={onCancel} disabled={submitting}>Cancel</button>
            <button type="submit" className="dbb-btn dbb-btn-primary" disabled={submitting}>
              {submitting ? "Saving..." : submitLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
