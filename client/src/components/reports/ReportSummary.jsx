export default function ReportSummary({ summary }) {
  const metrics = [
    ['Average', summary.average == null ? '—' : summary.average.toFixed(1), 'mg/dl'],
    ['Highest', summary.highest ?? '—', 'mg/dl'],
    ['Lowest', summary.lowest ?? '—', 'mg/dl'],
    ['Total readings', summary.count, 'readings'],
  ];
  return (
    <div className="row g-3 mb-3">
      {metrics.map(([label, value, unit]) => (
        <div className="col-6 col-lg-3" key={label}>
          <article className="card metric-card p-3 h-100">
            <span className="text-secondary small">{label}</span>
            <div className="metric-value">
              {value} <small>{unit}</small>
            </div>
          </article>
        </div>
      ))}
    </div>
  );
}
