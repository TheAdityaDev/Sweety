import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import pg from 'pg';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { migrate } from '../src/config/database.js';
import '../src/config/env.js';
const databaseUrl = process.env.TEST_DATABASE_URL;
const password = 'TestPass123!';
const date = '2026-10-15';
const makeUser = (name, email) => ({ name, email, password });
const header = (req) => req.set('X-Sweety-Request', '1');
test(
  'PostgreSQL-backed API: auth, ownership, validation, reports, concurrent writes and doctors',
  { skip: !databaseUrl && 'Set TEST_DATABASE_URL to a dedicated PostgreSQL test database.' },
  async (t) => {
    const schema = 'test_' + randomUUID().replaceAll('-', '');
    const admin = new pg.Pool({ connectionString: databaseUrl });
    await admin.query('CREATE SCHEMA ' + schema);
    const pool = new pg.Pool({
      connectionString: databaseUrl,
      options: '-c search_path=' + schema + ' -c DateStyle=SQL,DMY',
    });
    t.after(async () => {
      await pool.end();
      await admin.query('DROP SCHEMA ' + schema + ' CASCADE');
      await admin.end();
    });
    await Promise.all([migrate(pool), migrate(pool)]);
    const cacheStore = new Map();
    const cache = {
      get: async (id, v, f) => cacheStore.get(id + ':' + v + ':' + f),
      set: async (id, v, f, data) => cacheStore.set(id + ':' + v + ':' + f, data),
      invalidate: async (id, v) => {
        for (const key of cacheStore.keys())
          if (key.startsWith(id + ':' + v + ':')) cacheStore.delete(key);
      },
    };
    const config = {
      jwtSecret: 'integration-only-key-32-characters-long',
      cookieSecure: false,
      timeZone: 'UTC',
    };
    const app = createApp({ pool, config, cache, clock: () => new Date(date + 'T12:00:00Z') });
    const alice = request.agent(app),
      bob = request.agent(app),
      doc = request.agent(app);
    const add = (agent, slot, value, readingDate = date) =>
      header(agent.post('/api/readings')).send({ date: readingDate, slot, value });
    let aliceId, bobId, readingId;
    await t.test('register, hash password, duplicate email, login and authentication', async () => {
      const a = await header(alice.post('/api/auth/register'))
        .send(makeUser('Alice', 'ALICE@example.test'))
        .expect(201);
      aliceId = a.body.user.id;
      assert.equal(a.body.user.email, 'alice@example.test');
      assert.match(a.headers['set-cookie'][0], /HttpOnly/);
      assert.match(a.headers['set-cookie'][0], /SameSite=Strict/);
      const { rows } = await pool.query('SELECT password_hash FROM users WHERE id=$1', [aliceId]);
      assert.notEqual(rows[0].password_hash, password);
      assert.equal(await bcrypt.compare(password, rows[0].password_hash), true);
      await header(bob.post('/api/auth/register'))
        .send(makeUser('Bob', 'bob@example.test'))
        .expect(201)
        .then((r) => {
          bobId = r.body.user.id;
        });
      await header(request(app).post('/api/auth/register'))
        .send(makeUser('Alice', 'alice@example.test'))
        .expect(409);
      await request(app).get('/api/readings').expect(401);
      await header(request(app).post('/api/auth/login'))
        .send({ email: 'alice@example.test', password: 'incorrect' })
        .expect(401);
      await header(alice.post('/api/auth/logout')).send({}).expect(204);
      await alice.get('/api/auth/me').expect(401);
      await header(alice.post('/api/auth/login'))
        .send({ email: 'alice@example.test', password })
        .expect(200);
      await alice.post('/api/readings').send({ date, slot: 'morning', value: 100 }).expect(403);
    });
    await t.test('validation and concurrent uniqueness are enforced', async () => {
      await add(alice, 'morning', null)
        .expect(400)
        .expect((r) => assert.equal(r.body.field, 'value'));
      await add(alice, 'morning', 600.1).expect(400);
      await add(alice, 'morning', 100, '2026-10-16').expect(400);
      await add(alice, 'other', 100).expect(400);
      const results = await Promise.all([add(alice, 'morning', 100), add(alice, 'morning', 100)]);
      assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
      const created = results.find((r) => r.status === 201).body;
      assert.equal(created.date, date);
      readingId = created.id;
      await add(alice, 'after_breakfast', 120).expect(201);
      await add(alice, 'after_lunch', 141).expect(201);
      await add(alice, 'after_lunch', 142)
        .expect(409)
        .expect((r) => assert.match(r.body.message, /already have an After lunch/));
      await add(alice, 'after_dinner', 160).expect(201);
      await add(alice, 'after_lunch', 142)
        .expect(409)
        .expect((r) => assert.equal(r.body.message, 'You can add only 4 readings per day.'));
    });
    await t.test('ownership, pagination and update conflicts', async () => {
      await bob
        .get('/api/readings')
        .expect(200)
        .expect((r) => assert.equal(r.body.data.length, 0));
      await header(bob.put('/api/readings/' + readingId))
        .send({ date, slot: 'morning', value: 110 })
        .expect(404);
      await header(bob.delete('/api/readings/' + readingId)).expect(404);
      await alice
        .get('/api/readings?page=2&limit=2')
        .expect(200)
        .expect((r) => {
          assert.equal(r.body.data.length, 2);
          assert.equal(r.body.pagination.total, 4);
        });
      await header(alice.put('/api/readings/' + readingId))
        .send({ date, slot: 'after_lunch', value: 110 })
        .expect(409);
      await header(alice.put('/api/readings/' + readingId))
        .send({ date, slot: 'morning', value: 110 })
        .expect(200);
    });
    await t.test('daily, MTD, previous month, empty state and cache invalidation', async () => {
      await add(alice, 'morning', 90, '2026-10-01').expect(201);
      await add(alice, 'morning', 80, '2026-09-01').expect(201);
      await add(alice, 'after_lunch', 200, '2026-09-30').expect(201);
      const daily = await alice.get('/api/reports/daily?date=' + date).expect(200);
      assert.deepEqual(daily.body.summary, { highest: 160, lowest: 110, average: 132.8, count: 4 });
      assert.deepEqual(
        daily.body.readings.map((r) => r.slot),
        ['morning', 'after_breakfast', 'after_lunch', 'after_dinner'],
      );
      await alice
        .get('/api/reports/month-to-date?date=' + date)
        .expect(200)
        .expect((r) => assert.equal(r.body.summary.count, 5));
      await alice
        .get('/api/reports/monthly?date=' + date)
        .expect(200)
        .expect((r) => {
          assert.equal(r.body.start, '2026-09-01');
          assert.equal(r.body.end, '2026-09-30');
          assert.equal(r.body.summary.average, 140);
        });
      await bob
        .get('/api/reports/daily?date=' + date)
        .expect(200)
        .expect((r) =>
          assert.deepEqual(r.body.summary, {
            highest: null,
            lowest: null,
            average: null,
            count: 0,
          }),
        );
      await header(alice.delete('/api/readings/' + readingId)).expect(204);
      await alice
        .get('/api/reports/daily?date=' + date)
        .expect(200)
        .expect((r) => assert.equal(r.body.summary.count, 3));
    });
    await t.test('doctor can view assigned patient only; never write readings', async () => {
      const id = randomUUID();
      const hash = await bcrypt.hash(password, 4);
      await pool.query(
        "INSERT INTO users(id,name,email,password_hash,role) VALUES($1,'Doctor','doctor@example.test',$2,'doctor')",
        [id, hash],
      );
      await pool.query('INSERT INTO doctor_patients(doctor_id,patient_id) VALUES($1,$2)', [
        id,
        aliceId,
      ]);
      await header(doc.post('/api/auth/login'))
        .send({ email: 'doctor@example.test', password })
        .expect(200);
      await doc
        .get('/api/doctor/patients')
        .expect(200)
        .expect((r) =>
          assert.deepEqual(
            r.body.data.map((x) => x.id),
            [aliceId],
          ),
        );
      await doc.get('/api/doctor/patients/' + aliceId + '/reports/daily?date=' + date).expect(200);
      await doc.get('/api/doctor/patients/' + bobId + '/reports/daily?date=' + date).expect(404);
      await add(doc, 'morning', 100).expect(403);
      await alice.get('/api/doctor/patients').expect(403);
    });
  },
);
