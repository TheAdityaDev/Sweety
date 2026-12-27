import bcrypt from 'bcrypt';
import { randomUUID } from 'node:crypto';
import { HttpError } from '../utils/http-error.js';

const BCRYPT_ROUNDS = 12;
const dummyHash = bcrypt.hashSync('not-a-real-user-password', BCRYPT_ROUNDS);

export function publicUser({ id, name, email, role }) {
  return { id, name, email, role };
}

export async function registerUser(pool, { name, email, password }) {
  const hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  try {
    const { rows } = await pool.query(
      'INSERT INTO users(id, name, email, password_hash) VALUES($1,$2,$3,$4) RETURNING id,name,email,role',
      [randomUUID(), name, email, hash],
    );
    return rows[0];
  } catch (error) {
    if (error.code === '23505')
      throw new HttpError(409, 'An account with this email already exists.', 'email');
    throw error;
  }
}

export async function loginUser(pool, { email, password }) {
  const {
    rows: [user],
  } = await pool.query('SELECT id,name,email,role,password_hash FROM users WHERE email=$1', [
    email,
  ]);
  const valid = await bcrypt.compare(password, user?.password_hash || dummyHash);
  if (!user || !valid) throw new HttpError(401, 'Invalid email or password.');
  return publicUser(user);
}

export async function findUserById(pool, id) {
  const { rows } = await pool.query('SELECT id,name,email,role FROM users WHERE id=$1', [id]);
  return rows[0];
}
