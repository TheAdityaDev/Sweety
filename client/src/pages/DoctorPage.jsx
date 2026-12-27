import { useState } from 'react';
import { usePatients, useReport } from '../hooks/use-reports.js';
import QueryState from '../components/common/QueryState.jsx';
import ReportFilters from '../components/reports/ReportFilters.jsx';
import ReportPanel from '../components/reports/ReportPanel.jsx';

export default function DoctorPage({ session }) {
  const { user, today } = session;
  const [selected, setSelected] = useState('');
  const [date, setDate] = useState(today);
  const [type, setType] = useState('daily');
  const patients = usePatients(user.id);
  const patientId = selected || patients.data?.data[0]?.id || null;
  const report = useReport(user.id, type, date, patientId, Boolean(patientId));

  return (
    <>
      <h1 className="h3 mb-2">Patient reports</h1>
      <p className="text-secondary">Read-only access to assigned patients.</p>
      <QueryState query={patients}>
        {({ data }) =>
          data.length ? (
            <section className="card p-3 mb-3">
              <label htmlFor="patient" className="form-label">
                Patient
              </label>
              <select
                id="patient"
                className="form-select"
                value={patientId || ''}
                onChange={(event) => setSelected(event.target.value)}
              >
                {data.map((patient) => (
                  <option key={patient.id} value={patient.id}>
                    {patient.name}
                  </option>
                ))}
              </select>
            </section>
          ) : (
            <p className="alert alert-info">No patients assigned yet.</p>
          )
        }
      </QueryState>
      {patientId && (
        <>
          <ReportFilters
            date={date}
            today={today}
            type={type}
            onDateChange={setDate}
            onTypeChange={setType}
          />
          <QueryState query={report}>{(data) => <ReportPanel report={data} />}</QueryState>
        </>
      )}
    </>
  );
}
