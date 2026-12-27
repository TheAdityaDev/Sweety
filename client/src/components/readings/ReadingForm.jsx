import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { readingSchema } from '../../schemas/reading.schema.js';
import { slots } from '../../constants/readings.js';

export default function ReadingForm({ initial, today, onSave, onClose }) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(readingSchema(today)),
    defaultValues: {
      date: initial?.date || today,
      slot: initial?.slot || 'morning',
      value: String(initial?.value ?? ''),
    },
  });
  const editing = Boolean(initial?.id);

  async function submit(data) {
    try {
      await onSave(data, initial?.id);
    } catch (error) {
      setError(error.field || 'root', { message: error.message });
    }
  }

  return (
    <section className="card p-4 mb-4" aria-labelledby="reading-title">
      <h2 id="reading-title" className="h5">
        {editing ? 'Edit reading' : 'Add a reading'}
      </h2>
      <form onSubmit={handleSubmit(submit)} noValidate>
        <div className="row g-3">
          <div className="col-md-4">
            <label htmlFor="reading-date" className="form-label">
              Date
            </label>
            <input
              id="reading-date"
              type="date"
              className="form-control"
              max={today}
              min="0001-01-01"
              {...register('date')}
              aria-invalid={Boolean(errors.date)}
            />
          </div>
          <div className="col-md-4">
            <label htmlFor="reading-slot" className="form-label">
              Time slot
            </label>
            <select
              id="reading-slot"
              className="form-select"
              {...register('slot')}
              aria-invalid={Boolean(errors.slot)}
            >
              {slots.map((slot) => (
                <option key={slot.id} value={slot.id}>
                  {slot.label}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-4">
            <label htmlFor="reading-value" className="form-label">
              Glucose value (mg/dl)
            </label>
            <input
              id="reading-value"
              className="form-control"
              inputMode="numeric"
              placeholder="e.g. 118"
              {...register('value')}
              aria-invalid={Boolean(errors.value)}
            />
          </div>
        </div>
        {Object.values(errors)[0]?.message && (
          <p role="alert" className="alert alert-danger mt-3 mb-0">
            {Object.values(errors)[0].message}
          </p>
        )}
        <div className="d-flex justify-content-end gap-2 mt-3">
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancel
          </button>
          <button type="submit" className="btn btn-success" disabled={isSubmitting}>
            {isSubmitting ? 'Saving…' : editing ? 'Save changes' : 'Save reading'}
          </button>
        </div>
      </form>
    </section>
  );
}
