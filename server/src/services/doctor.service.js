import { HttpError } from '../utils/http-error.js';

export async function listPatients(pool, doctorId) {
  const { rows } = await pool.query(
    `SELECT u.id,u.name FROM doctor_patients a JOIN users u ON u.id=a.patient_id
     WHERE a.doctor_id=$1 AND u.role='patient' ORDER BY u.name,u.id`,
    [doctorId],
  );
  return rows;
}

export async function assertAssignedPatient(pool, doctorId, patientId) {
  const result = await pool.query(
    `SELECT 1 FROM doctor_patients a JOIN users u ON u.id=a.patient_id
     WHERE a.doctor_id=$1 AND a.patient_id=$2 AND u.role='patient'`,
    [doctorId, patientId],
  );
  if (!result.rowCount) throw new HttpError(404, 'Patient not found.');
}
