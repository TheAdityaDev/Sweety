CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY,
  name varchar(100) NOT NULL,
  email varchar(254) NOT NULL UNIQUE CHECK (email = lower(email)),
  password_hash text NOT NULL,
  role varchar(10) NOT NULL DEFAULT 'patient' CHECK (role IN ('patient', 'doctor')),
  report_version bigint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS readings (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reading_date date NOT NULL,
  slot varchar(24) NOT NULL CHECK (slot IN ('morning','after_breakfast','after_lunch','after_dinner')),
  value integer NOT NULL CHECK (value BETWEEN 40 AND 600),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT readings_one_slot_per_day UNIQUE (user_id, reading_date, slot)
);
-- Four possible slots + unique constraint guarantees at most four readings daily,
-- even when requests are concurrent. The unique index also supports report filters.
CREATE TABLE IF NOT EXISTS doctor_patients (
  doctor_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  patient_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (doctor_id, patient_id),
  CHECK (doctor_id <> patient_id)
);
