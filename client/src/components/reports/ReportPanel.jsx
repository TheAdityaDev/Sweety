import { lazy, Suspense } from 'react';
import { formatDate } from '../../utils/dates.js';
import { reportTypes } from '../../constants/readings.js';
import DailyReadings from './DailyReadings.jsx';
import ReportSummary from './ReportSummary.jsx';
const ReportChart = lazy(() => import('./ReportChart.jsx'));

export default function ReportPanel({ report, onAdd, onEdit, onDelete }) {
  const label = reportTypes.find((type) => type.id === report.type).label;
  const period =
    report.start === report.end
      ? formatDate(report.start)
      : `${formatDate(report.start)} – ${formatDate(report.end)}`;
  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-2">
        <h2 className="h5 mb-0">{label} overview</h2>
        <span className="text-secondary small">{period}</span>
      </div>
      <ReportSummary summary={report.summary} />
      {report.type === 'daily' ? (
        <DailyReadings
          readings={report.readings}
          date={report.start}
          onAdd={onAdd}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ) : (
        <section className="card p-4 mb-3">
          <h2 className="h5">Glucose trend</h2>
          {report.readings.length === 0 ? (
            <p className="text-secondary mb-0">No readings for this period yet.</p>
          ) : (
            <Suspense fallback={<p>Loading chart…</p>}>
              <ReportChart readings={report.readings} />
            </Suspense>
          )}
        </section>
      )}
    </>
  );
}
