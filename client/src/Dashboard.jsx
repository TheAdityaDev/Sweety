import { useEffect, useState } from 'react';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Coffee,
  Droplet,
  Droplets,
  LayoutDashboard,
  LogOut,
  Moon,
  Plus,
  Pencil,
  Sun,
  Sunrise,
  Trash2,
  Users,
  X,
  RefreshCw,
  ChartNoAxesCombined,
  Check,
} from 'lucide-react';
import { lazy, Suspense } from 'react';
const ReportChart = lazy(() => import('./ReportChart.jsx'));
import { api } from './api.js';
import { slots, reportTypes, formatDate, shiftDate } from './model.js';
import { Brand } from './Auth.jsx';
import ReadingForm from './ReadingForm.jsx';
const icons = { sunrise: Sunrise, coffee: Coffee, sun: Sun, moon: Moon };
function SlotIcon({ slot, size = 20 }) {
  const Icon = icons[slots.find((s) => s.id === slot)?.icon] || Droplet;
  return <Icon size={size} />;
}
function Empty({
  text = 'No readings for this period yet.',
  detail = 'Your readings will appear here once recorded.',
}) {
  return (
    <div className="empty">
      <Droplets size={28} />
      <strong>{text}</strong>
      <span>{detail}</span>
    </div>
  );
}
function Summary({ summary }) {
  const metrics = [
    {
      label: 'Average glucose',
      value: summary?.average == null ? '—' : summary.average.toFixed(1),
      unit: 'mg/dl',
      icon: Activity,
      color: 'green',
    },
    {
      label: 'Highest reading',
      value: summary?.highest ?? '—',
      unit: 'mg/dl',
      icon: ArrowUpRight,
      color: 'orange',
    },
    {
      label: 'Lowest reading',
      value: summary?.lowest ?? '—',
      unit: 'mg/dl',
      icon: ArrowDownRight,
      color: 'blue',
    },
    {
      label: 'Total readings',
      value: summary?.count ?? '—',
      unit: 'readings',
      icon: ClipboardList,
      color: 'purple',
    },
  ];
  return (
    <div className="stats-grid">
      {metrics.map(({ label, value, unit, icon: Icon, color }) => (
        <article className="stat-card" key={label}>
          <div className="stat-top">
            <span className={'stat-icon ' + color}>
              <Icon size={20} />
            </span>
            <span>{label}</span>
          </div>
          <div className="stat-number">
            {value}
            <small>{unit}</small>
          </div>
        </article>
      ))}
    </div>
  );
}
function DailySlots({ readings, date, doctor, onAdd, onEdit, onDelete }) {
  return (
    <div className="slot-list">
      {slots.map((s) => {
        const reading = readings.find((r) => r.slot === s.id);
        return (
          <div className="slot-row" key={s.id}>
            <span className={'slot-icon ' + s.id}>
              <SlotIcon slot={s.id} />
            </span>
            <div className="slot-name">
              <strong>{s.label}</strong>
              <span>{reading ? 'Recorded' : 'Not recorded'}</span>
            </div>
            {reading ? (
              <>
                <div className="slot-value">
                  {reading.value}
                  <small> mg/dl</small>
                </div>
                {!doctor && (
                  <div className="row-actions">
                    <button
                      className="icon-button"
                      aria-label={'Edit ' + s.label}
                      onClick={() => onEdit(reading)}
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      className="icon-button delete"
                      aria-label={'Delete ' + s.label}
                      onClick={() => onDelete(reading)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                )}
              </>
            ) : !doctor ? (
              <button className="button outline small" onClick={() => onAdd({ date, slot: s.id })}>
                <Plus size={15} /> Add
              </button>
            ) : (
              <span className="muted">—</span>
            )}
          </div>
        );
      })}
    </div>
  );
}
function History({ rows, pagination, setPage, onEdit, onDelete }) {
  return (
    <section className="panel history">
      <header className="panel-header">
        <div>
          <h2>Reading history</h2>
          <p className="muted">All your recorded measurements</p>
        </div>
        <span className="pill neutral">{pagination?.total ?? 0} total</span>
      </header>
      {!rows.length ? (
        <Empty text="No readings yet." detail="Add a reading to get started." />
      ) : (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Time slot</th>
                  <th>Glucose (mg/dl)</th>
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>{formatDate(r.date)}</td>
                    <td>
                      <span className="table-slot">
                        <SlotIcon slot={r.slot} size={16} />
                        {slots.find((s) => s.id === r.slot)?.label}
                      </span>
                    </td>
                    <td className="reading-num">{r.value}</td>
                    <td>
                      <div className="row-actions">
                        <button
                          className="icon-button"
                          aria-label={'Edit ' + formatDate(r.date) + ' ' + r.slot}
                          onClick={() => onEdit(r)}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          className="icon-button delete"
                          aria-label={'Delete ' + formatDate(r.date) + ' ' + r.slot}
                          onClick={() => onDelete(r)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <footer className="pagination">
            <span>
              Page {pagination?.page} of {Math.max(1, pagination?.totalPages || 1)}
            </span>
            <div>
              <button
                className="icon-button"
                disabled={pagination?.page <= 1}
                onClick={() => setPage((p) => p - 1)}
                aria-label="Previous page"
              >
                <ChevronLeft size={19} />
              </button>
              <button
                className="icon-button"
                disabled={pagination?.page >= pagination?.totalPages}
                onClick={() => setPage((p) => p + 1)}
                aria-label="Next page"
              >
                <ChevronRight size={19} />
              </button>
            </div>
          </footer>
        </>
      )}
    </section>
  );
}
function ConfirmDelete({ reading, onCancel, onConfirm, busy }) {
  return (
    <div className="modal-overlay">
      <section
        className="modal confirm"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-title"
      >
        <div className="modal-heading">
          <span className="icon-square danger">
            <Trash2 size={22} />
          </span>
          <button
            className="icon-button"
            onClick={onCancel}
            aria-label="Cancel deletion"
            disabled={busy}
          >
            <X size={20} />
          </button>
        </div>
        <h2 id="delete-title">Delete this reading?</h2>
        <p className="muted">
          {formatDate(reading.date)} · {slots.find((s) => s.id === reading.slot)?.label} ·{' '}
          {reading.value} mg/dl. This cannot be undone.
        </p>
        <div className="modal-actions">
          <button className="button secondary" disabled={busy} onClick={onCancel}>
            Cancel
          </button>
          <button className="button danger-button" disabled={busy} onClick={onConfirm}>
            {busy ? 'Deleting…' : 'Delete reading'}
          </button>
        </div>
      </section>
    </div>
  );
}
export default function Dashboard({ session, onLogout }) {
  const { user, today, timeZone } = session;
  const doctor = user.role === 'doctor';
  const [date, setDate] = useState(today);
  const [type, setType] = useState('daily');
  const [section, setSection] = useState('overview');
  const [report, setReport] = useState(null);
  const [history, setHistory] = useState({ data: [], pagination: null });
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [patients, setPatients] = useState([]);
  const [patientId, setPatientId] = useState('');
  const [form, setForm] = useState(null);
  const [deletion, setDeletion] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(!doctor);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  function handleError(err) {
    if (err.name === 'AbortError') return;
    if (err.status === 401) onLogout();
    else setError(err.message);
  }
  useEffect(() => {
    if (!doctor) return;
    const controller = new AbortController();
    api('/doctor/patients', { signal: controller.signal })
      .then(({ data }) => {
        setPatients(data);
        setPatientId(data[0]?.id || '');
      })
      .catch(handleError);
    return () => controller.abort();
  }, [doctor]);
  useEffect(() => {
    if (doctor && !patientId) {
      setReport(null);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setReport(null);
    const route = doctor ? '/doctor/patients/' + patientId + '/reports/' : '/reports/';
    api(route + type + '?date=' + encodeURIComponent(date), { signal: controller.signal })
      .then(setReport)
      .catch(handleError)
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [date, type, patientId, revision, doctor]);
  useEffect(() => {
    if (doctor) return;
    const controller = new AbortController();
    setHistoryLoading(true);
    api('/readings?page=' + page + '&limit=10', { signal: controller.signal })
      .then((data) => {
        setHistory(data);
        if (page > 1 && data.pagination.totalPages < page)
          setPage(Math.max(1, data.pagination.totalPages));
      })
      .catch(handleError)
      .finally(() => {
        if (!controller.signal.aborted) setHistoryLoading(false);
      });
    return () => controller.abort();
  }, [page, revision, doctor]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 4000);
    return () => clearTimeout(timer);
  }, [notice]);
  function add(initial = { date, slot: 'morning' }) {
    setForm(initial);
    setError('');
  }
  async function save(data, id) {
    try {
      await api('/readings' + (id ? '/' + id : ''), { method: id ? 'PUT' : 'POST', body: data });
    } catch (err) {
      if (err.status === 401) onLogout();
      throw err;
    }
    setForm(null);
    setDate(data.date);
    setType('daily');
    setPage(1);
    setRevision((r) => r + 1);
    setNotice(id ? 'Reading updated.' : 'Reading saved.');
  }
  async function remove() {
    setDeleteBusy(true);
    try {
      await api('/readings/' + deletion.id, { method: 'DELETE' });
      setDeletion(null);
      setRevision((r) => r + 1);
      setNotice('Reading deleted.');
    } catch (err) {
      handleError(err);
      setDeletion(null);
    } finally {
      setDeleteBusy(false);
    }
  }
  async function logout() {
    try {
      await api('/auth/logout', { method: 'POST', body: {} });
      onLogout();
    } catch (err) {
      handleError(err);
    }
  }
  const period = report
    ? report.start === report.end
      ? formatDate(report.start)
      : formatDate(report.start, { day: 'numeric', month: 'short' }) +
        ' – ' +
        formatDate(report.end)
    : 'Select a date';
  const initials = user.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0].toUpperCase())
    .join('');
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Brand />
        <nav aria-label="Main navigation">
          <button
            className={'nav-link ' + (section === 'overview' ? 'active' : '')}
            onClick={() => setSection('overview')}
          >
            <LayoutDashboard size={19} />
            {doctor ? 'Patient reports' : 'Overview'}
          </button>
          {!doctor && (
            <button
              className={'nav-link ' + (section === 'history' ? 'active' : '')}
              onClick={() => setSection('history')}
            >
              <ClipboardList size={19} />
              Reading history
            </button>
          )}
          <button
            className={'nav-link ' + (section === 'reports' ? 'active' : '')}
            onClick={() => {
              setSection('reports');
              setType('month-to-date');
            }}
          >
            <ChartNoAxesCombined size={19} />
            Reports
          </button>
        </nav>
        <div className="sidebar-bottom">
          <div className="profile">
            <span className="avatar">{initials}</span>
            <div>
              <strong>{user.name}</strong>
              <span>{doctor ? 'Doctor' : 'Patient account'}</span>
            </div>
          </div>
          <button className="nav-link logout" onClick={logout}>
            <LogOut size={18} /> Log out
          </button>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div className="breadcrumb">
            <span>My workspace</span>
            <ChevronRight size={16} />
            <strong>
              {section === 'history'
                ? 'Reading history'
                : section === 'reports'
                  ? 'Reports'
                  : doctor
                    ? 'Patient reports'
                    : 'Overview'}
            </strong>
          </div>
          <div className="today">
            <CalendarDays size={16} />
            {formatDate(today, {
              weekday: 'short',
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
          </div>
        </header>
        <main className="main-content">
          <div className="welcome">
            <div>
              <h1>
                {section === 'history'
                  ? 'Reading history'
                  : section === 'reports'
                    ? 'Glucose reports'
                    : doctor
                      ? 'Patient reports'
                      : `Hello, ${user.name.split(' ')[0]}`}
              </h1>
              <p>
                {section === 'history'
                  ? 'Review or update your recorded measurements.'
                  : doctor
                    ? 'View reports for your assigned patients.'
                    : 'Keep track of your glucose readings, one day at a time.'}
              </p>
            </div>
            {!doctor && (
              <button className="button primary add-button" onClick={() => add()}>
                <Plus size={20} /> Add reading
              </button>
            )}
          </div>
          {notice && (
            <div className="toast" role="status">
              <Check size={18} />
              {notice}
              <button
                className="icon-button"
                onClick={() => setNotice('')}
                aria-label="Dismiss notification"
              >
                <X size={16} />
              </button>
            </div>
          )}
          {error && (
            <div className="alert banner" role="alert">
              {error}
              <button
                className="text-button"
                onClick={() => {
                  setError('');
                  setRevision((r) => r + 1);
                }}
              >
                <RefreshCw size={15} /> Retry
              </button>
              <button
                className="icon-button"
                onClick={() => setError('')}
                aria-label="Dismiss error"
              >
                <X size={17} />
              </button>
            </div>
          )}
          {doctor && (
            <div className="patient-select">
              <Users size={19} />
              <label htmlFor="patient">Patient</label>
              <select id="patient" value={patientId} onChange={(e) => setPatientId(e.target.value)}>
                <option value="" disabled>
                  Select a patient
                </option>
                {patients.map((p) => (
                  <option value={p.id} key={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          {section !== 'history' && (
            <>
              <div className="report-controls">
                <div role="group" aria-label="Report type" className="tabs">
                  {reportTypes.map((t) => (
                    <button
                      key={t.id}
                      aria-pressed={type === t.id}
                      className={type === t.id ? 'selected' : ''}
                      onClick={() => setType(t.id)}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <div className="date-controls">
                  <button
                    className="icon-button"
                    aria-label="Previous date"
                    disabled={date === '0001-01-01'}
                    onClick={() => setDate((d) => shiftDate(d, -1))}
                  >
                    <ChevronLeft size={19} />
                  </button>
                  <input
                    type="date"
                    aria-label="Selected report date"
                    min="0001-01-01"
                    max={today}
                    value={date}
                    onChange={(e) => {
                      if (e.target.value && e.target.value <= today) setDate(e.target.value);
                    }}
                  />
                  <button
                    className="icon-button"
                    aria-label="Next date"
                    disabled={date >= today}
                    onClick={() => setDate((d) => shiftDate(d, 1))}
                  >
                    <ChevronRight size={19} />
                  </button>
                </div>
              </div>
              <div className="section-heading">
                <h2>
                  {type === 'daily'
                    ? 'Daily overview'
                    : type === 'monthly'
                      ? 'Previous month overview'
                      : 'Month-to-date overview'}
                </h2>
                <span className="muted">{loading ? 'Loading…' : period}</span>
              </div>
              {doctor && !patientId ? (
                <section className="panel">
                  <Empty
                    text="No patient selected."
                    detail="Only assigned patients appear in this list."
                  />
                </section>
              ) : (
                <>
                  <Summary summary={report?.summary} />
                  <section className="panel report-panel">
                    <header className="panel-header">
                      <div>
                        <h2>{type === 'daily' ? 'Daily readings' : 'Glucose trend'}</h2>
                        <p className="muted">
                          {type === 'daily'
                            ? 'Four scheduled time slots'
                            : 'Every recorded measurement in this period'}
                        </p>
                      </div>
                      {type === 'daily' && report && (
                        <span className="pill">{report.summary.count}/4 recorded</span>
                      )}
                    </header>
                    {loading ? (
                      <div className="loading" role="status">
                        Loading report…
                      </div>
                    ) : !report ? (
                      <Empty text="Report unavailable." detail="Please try again." />
                    ) : type === 'daily' ? (
                      <>
                        {report.summary.count === 0 && (
                          <p className="empty-note">No readings yet for this date.</p>
                        )}
                        <DailySlots
                          readings={report.readings}
                          date={date}
                          doctor={doctor}
                          onAdd={add}
                          onEdit={setForm}
                          onDelete={setDeletion}
                        />
                      </>
                    ) : (
                      <Suspense
                        fallback={
                          <div className="loading" role="status">
                            Loading chart…
                          </div>
                        }
                      >
                        <ReportChart readings={report?.readings} />
                      </Suspense>
                    )}
                  </section>
                </>
              )}
            </>
          )}
          {!doctor &&
            (section === 'history' || section === 'overview') &&
            (historyLoading ? (
              <section className="panel loading" role="status">
                Loading reading history…
              </section>
            ) : (
              <History
                rows={history.data}
                pagination={history.pagination}
                setPage={setPage}
                onEdit={setForm}
                onDelete={setDeletion}
              />
            ))}
          <footer className="page-footer">
            <span>
              <Droplet size={14} /> Sweety · Personal glucose journal
            </span>
            <span>Dates: {timeZone}</span>
          </footer>
        </main>
      </div>
      {form && (
        <ReadingForm initial={form} today={today} onSave={save} onClose={() => setForm(null)} />
      )}
      {deletion && (
        <ConfirmDelete
          reading={deletion}
          busy={deleteBusy}
          onCancel={() => setDeletion(null)}
          onConfirm={remove}
        />
      )}
    </div>
  );
}
