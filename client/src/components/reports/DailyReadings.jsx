import { slots } from '../../constants/readings.js';
import ReadingActions from '../readings/ReadingActions.jsx';

export default function DailyReadings({ readings, date, onAdd, onEdit, onDelete }) {
  const canEdit = Boolean(onAdd);
  return (
    <section className="card p-4 mb-3">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2 className="h5 mb-0">Daily readings</h2>
        <span className="badge text-bg-light">{readings.length}/4 recorded</span>
      </div>
      {readings.length === 0 && <p className="text-secondary">No readings yet for this date.</p>}
      <div className="table-responsive">
        <table className="table align-middle mb-0">
          <thead>
            <tr>
              <th>Time slot</th>
              <th>Value (mg/dl)</th>
              {canEdit && <th className="text-end">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {slots.map((slot) => {
              const reading = readings.find((item) => item.slot === slot.id);
              return (
                <tr key={slot.id}>
                  <td>{slot.label}</td>
                  <td>
                    {reading ? (
                      <strong>{reading.value}</strong>
                    ) : (
                      <span className="text-secondary">Not recorded</span>
                    )}
                  </td>
                  {canEdit && (
                    <td className="text-end">
                      {reading ? (
                        <ReadingActions reading={reading} onEdit={onEdit} onDelete={onDelete} />
                      ) : (
                        <button
                          className="btn btn-sm btn-outline-success"
                          onClick={() => onAdd({ date, slot: slot.id })}
                        >
                          Add
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
