import { getReport } from '../services/report.service.js';

export async function report(req, res) {
  res.json(
    await getReport(
      req.app.locals,
      req.user.id,
      req.validated.params.type,
      req.validated.query.date,
    ),
  );
}
