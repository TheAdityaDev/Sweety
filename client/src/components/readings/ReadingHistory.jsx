import { slotLabel } from '../../constants/readings.js';
import { formatDate } from '../../utils/dates.js';
import ReadingActions from './ReadingActions.jsx';

export default function ReadingHistory({ history, onPageChange, onEdit, onDelete }) {
  const { data, pagination } = history;
  return (
    <section className="card p-4">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2 className="h5 mb-0">Reading history</h2>
        <span className="text-secondary">{pagination.total} total</span>
      </div>
      {!data.length ? (
        <p className="text-secondary mb-0">No readings yet. Add a reading to get started.</p>
      ) : (
        <div className="table-responsive">
          <table className="table align-middle mb-0">
            <thead>
              <tr>
                <th>Date</th>
                <th>Time slot</th>
                <th>Value (mg/dl)</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.map((reading) => (
                <tr key={reading.id}>
                  <td>{formatDate(reading.date)}</td>
                  <td>{slotLabel(reading.slot)}</td>
                  <td>{reading.value}</td>
                  <td>
                    <ReadingActions reading={reading} onEdit={onEdit} onDelete={onDelete} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {pagination.totalPages > 1 && (
        <div className="d-flex justify-content-between align-items-center mt-3 flex-wrap gap-2">
          <span className="text-secondary small">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <div className="btn-group">
            <button
              className="btn btn-sm btn-outline-secondary"
              disabled={pagination.page <= 1}
              onClick={() => onPageChange(pagination.page - 1)}
            >
              Previous page
            </button>
            <button
              className="btn btn-sm btn-outline-secondary"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => onPageChange(pagination.page + 1)}
            >
              Next page
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
