import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useReadings, useReadingActions } from '../hooks/use-readings.js';
import { useReport } from '../hooks/use-reports.js';
import QueryState from '../components/common/QueryState.jsx';
import ReadingForm from '../components/readings/ReadingForm.jsx';
import ReadingHistory from '../components/readings/ReadingHistory.jsx';
import ReportFilters from '../components/reports/ReportFilters.jsx';
import ReportPanel from '../components/reports/ReportPanel.jsx';

export default function PatientPage({ session }) {
  const { user, today } = session;
  const [date, setDate] = useState(today);
  const [type, setType] = useState('daily');
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null);
  const [notice, setNotice] = useState('');
  const report = useReport(user.id, type, date);
  const history = useReadings(user.id, page);
  const { save, remove } = useReadingActions();

  function openForm(initial = { date, slot: 'morning' }) {
    setForm(initial);
    setNotice('');
  }

  async function saveForm(reading, id) {
    await save.mutateAsync({ reading, id });
    setDate(reading.date);
    setType('daily');
    setPage(1);
    setForm(null);
    setNotice(id ? 'Reading updated.' : 'Reading saved.');
  }

  async function deleteReading(reading) {
    if (!window.confirm('Delete this reading? This cannot be undone.')) return;
    setNotice('');
    try {
      await remove.mutateAsync(reading.id);
      setPage(1);
      setNotice('Reading deleted.');
    } catch (error) {
      setNotice(error.message);
    }
  }

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h1 className="h3 mb-1">Hello, {user.name.split(' ')[0]}</h1>
          <p className="text-secondary mb-0">Your glucose journal</p>
        </div>
        <button className="btn btn-success" onClick={() => openForm()}>
          <Plus size={18} /> Add reading
        </button>
      </div>
      {notice && (
        <p role="status" className="alert alert-info">
          {notice}
        </p>
      )}
      {form && (
        <ReadingForm
          key={form.id || form.date + form.slot}
          initial={form}
          today={today}
          onSave={saveForm}
          onClose={() => setForm(null)}
        />
      )}
      <ReportFilters
        date={date}
        today={today}
        type={type}
        onDateChange={setDate}
        onTypeChange={setType}
      />
      <QueryState query={report}>
        {(data) => (
          <ReportPanel report={data} onAdd={openForm} onEdit={openForm} onDelete={deleteReading} />
        )}
      </QueryState>
      <QueryState query={history}>
        {(data) => (
          <ReadingHistory
            history={data}
            onPageChange={setPage}
            onEdit={openForm}
            onDelete={deleteReading}
          />
        )}
      </QueryState>
    </>
  );
}
