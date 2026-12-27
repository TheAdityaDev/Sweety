import * as readings from '../services/reading.service.js';

export async function list(req, res) {
  res.json(await readings.listReadings(req.app.locals.pool, req.user.id, req.validated.query));
}

export async function create(req, res) {
  res
    .status(201)
    .json(await readings.createReading(req.app.locals, req.user.id, req.validated.body));
}

export async function update(req, res) {
  res.json(
    await readings.updateReading(
      req.app.locals,
      req.user.id,
      req.validated.params.id,
      req.validated.body,
    ),
  );
}

export async function remove(req, res) {
  await readings.deleteReading(req.app.locals, req.user.id, req.validated.params.id);
  res.sendStatus(204);
}
