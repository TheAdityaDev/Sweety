import bcrypt from 'bcrypt';
import { randomUUID } from 'node:crypto';
import { loadConfig } from '../src/config/env.js';
import { createPool, migrate, transaction } from '../src/config/database.js';
import { todayInZone } from '../src/utils/dates.js';
const config = loadConfig();
const pool = createPool(config);
const DEMO_PASSWORD = 'SweetyDemo123!';
const today = todayInZone(config.timeZone);
const slots = ['morning', 'after_breakfast', 'after_lunch', 'after_dinner'];
const dateBefore = (days) => {
  const date = new Date(today + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
};
try {
  await migrate(pool);
  const hash = await bcrypt.hash(DEMO_PASSWORD, 12);
  await transaction(pool, async (client) => {
    async function account(name, email, role) {
      const { rows } = await client.query(
        'INSERT INTO users(id,name,email,password_hash,role) VALUES($1,$2,$3,$4,$5) ON CONFLICT(email) DO UPDATE SET name=EXCLUDED.name,password_hash=EXCLUDED.password_hash,role=EXCLUDED.role RETURNING id',
        [randomUUID(), name, email, hash, role],
      );
      return rows[0].id;
    }
    const patient = await account('Alex Demo', 'patient@sweety.example', 'patient');
    const doctor = await account('Dr. Morgan Demo', 'doctor@sweety.example', 'doctor');
    await client.query(
      'INSERT INTO doctor_patients(doctor_id,patient_id) VALUES($1,$2) ON CONFLICT DO NOTHING',
      [doctor, patient],
    );
    // Artificial demo data across the current and previous months, not health advice.
    for (let day = 0; day < 60; day++) {
      if (day > 0 && day % 4 === 3) continue;
      const count = day === 0 ? 3 : day % 3 === 0 ? 4 : 2;
      for (let i = 0; i < count; i++) {
        const value = 86 + ((day * 13 + i * 31) % 77);
        await client.query(
          'INSERT INTO readings(id,user_id,reading_date,slot,value) VALUES($1,$2,$3,$4,$5) ON CONFLICT(user_id,reading_date,slot) DO NOTHING',
          [randomUUID(), patient, dateBefore(day), slots[i], value],
        );
      }
    }
    await client.query('UPDATE users SET report_version=report_version+1 WHERE id=$1', [patient]);
  });
  console.log(
    'Demo patient: patient@sweety.example / SweetyDemo123!\nDemo doctor: doctor@sweety.example / SweetyDemo123!\nUse only on local development databases.',
  );
} finally {
  await pool.end();
}
