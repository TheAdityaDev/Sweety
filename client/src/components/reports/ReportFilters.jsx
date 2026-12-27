import { reportTypes } from '../../constants/readings.js';

export default function ReportFilters({ date, today, type, onDateChange, onTypeChange }) {
  return (
    <div className="report-filters card p-3 mb-3">
      <div className="d-flex flex-wrap gap-2" role="group" aria-label="Report type">
        {reportTypes.map((report) => (
          <button
            key={report.id}
            aria-pressed={type === report.id}
            className={`btn btn-sm ${type === report.id ? 'btn-success' : 'btn-outline-secondary'}`}
            onClick={() => onTypeChange(report.id)}
          >
            {report.label}
          </button>
        ))}
      </div>
      <input
        aria-label="Selected report date"
        className="form-control form-control-sm report-date"
        type="date"
        min="0001-01-01"
        max={today}
        value={date}
        onChange={(event) => {
          if (event.target.value && event.target.value <= today) onDateChange(event.target.value);
        }}
      />
    </div>
  );
}
