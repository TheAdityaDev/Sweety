import { loadConfig } from '../src/config/env.js';
import { createPool, transaction } from '../src/config/database.js';
const [doctorEmail, patientEmail] = process.argv.slice(2).map((x) => x.trim().toLowerCase());
if (!doctorEmail || !patientEmail)
  throw new Error('Usage: node server/scripts/assign-doctor.js doctor-email patient-email');
const pool = createPool(loadConfig());
try {
  await transaction(pool, async (client) => {
    const doctor = await client.query("SELECT id FROM users WHERE email=$1 AND role='doctor'", [
      doctorEmail,
    ]);
    const patient = await client.query("SELECT id FROM users WHERE email=$1 AND role='patient'", [
      patientEmail,
    ]);
    if (!doctor.rowCount || !patient.rowCount)
      throw new Error('Doctor or patient account not found.');
    await client.query(
      'INSERT INTO doctor_patients(doctor_id,patient_id) VALUES($1,$2) ON CONFLICT DO NOTHING',
      [doctor.rows[0].id, patient.rows[0].id],
    );
  });
  console.log('Patient assigned to doctor.');
} finally {
  await pool.end();
}
