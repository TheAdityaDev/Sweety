import { useEffect, useRef, useState } from 'react';
import { X, Check, Droplets } from 'lucide-react';
import { slots, validateForm } from './model.js';
export default function ReadingForm({ initial, today, onSave, onClose }) {
  const [form, setForm] = useState({
    date: initial?.date || today,
    slot: initial?.slot || 'morning',
    value: initial?.value?.toString() ?? '',
  });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const valueRef = useRef(null);
  const dialog = useRef(null);
  const editing = Boolean(initial?.id);
  useEffect(() => {
    const previous = document.activeElement;
    valueRef.current?.focus();
    return () => previous?.focus?.();
  }, []);
  function keyDown(event) {
    if (event.key === 'Escape' && !busy) onClose();
    if (event.key === 'Tab') {
      const items = [
        ...dialog.current.querySelectorAll(
          'button:not(:disabled), input:not(:disabled), select:not(:disabled)',
        ),
      ];
      const first = items[0],
        last = items.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      }
      if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    }
  }
  function change(e) {
    setForm((old) => ({ ...old, [e.target.name]: e.target.value }));
    setError(null);
  }
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const problem = validateForm(form, today);
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onSave({ date: form.date, slot: form.slot, value: Number(form.value) }, initial?.id);
    } catch (err) {
      setError({ message: err.message || 'Unable to save reading.', field: err.field });
    } finally {
      setBusy(false);
    }
  }
  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="reading-title"
        ref={dialog}
        onKeyDown={keyDown}
      >
        <div className="modal-heading">
          <span className="icon-square">
            <Droplets size={23} />
          </span>
          <button
            type="button"
            className="icon-button"
            aria-label="Close form"
            onClick={onClose}
            disabled={busy}
          >
            <X size={21} />
          </button>
        </div>
        <h2 id="reading-title">{editing ? 'Edit reading' : 'Add a reading'}</h2>
        <p className="muted">Record your blood glucose measurement.</p>
        <form onSubmit={submit} noValidate>
          <label htmlFor="reading-date">Date</label>
          <input
            id="reading-date"
            name="date"
            type="date"
            max={today}
            min="0001-01-01"
            value={form.date}
            onChange={change}
            aria-invalid={error?.field === 'date'}
          />
          <label htmlFor="reading-slot">Time slot</label>
          <select
            id="reading-slot"
            name="slot"
            value={form.slot}
            onChange={change}
            aria-invalid={error?.field === 'slot'}
          >
            {slots.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
          <label htmlFor="reading-value">Glucose value (mg/dl)</label>
          <div className="input-unit">
            <input
              id="reading-value"
              ref={valueRef}
              name="value"
              inputMode="numeric"
              value={form.value}
              onChange={change}
              placeholder="e.g. 118"
              aria-invalid={error?.field === 'value'}
            />
            <span>mg/dl</span>
          </div>
          <small className="muted">Enter a whole number from 40 to 600.</small>
          {error && (
            <p role="alert" className="alert">
              {error.message}
            </p>
          )}
          <div className="modal-actions">
            <button type="button" className="button secondary" disabled={busy} onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="button primary" disabled={busy}>
              <Check size={17} />
              {busy ? 'Saving…' : editing ? 'Save changes' : 'Save reading'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
