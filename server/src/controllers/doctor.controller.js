import { listPatients, assertAssignedPatient } from '../services/doctor.service.js';
import { getReport } from '../services/report.service.js';

export async function patients(req, res) {
  res.json({ data: await listPatients(req.app.locals.pool, req.user.id) });
}

export async function patientReport(req, res) {
  const { id, type } = req.validated.params;
  await assertAssignedPatient(req.app.locals.pool, req.user.id, id);
  res.json(await getReport(req.app.locals, id, type, req.validated.query.date));
}
