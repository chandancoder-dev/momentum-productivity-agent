import * as planService from '../services/plan.service.js';

export async function listPlans(_req, res, next) {
  try {
    return res.status(200).json({ plans: await planService.listPlans() });
  } catch (error) {
    return next(error);
  }
}

export async function getPlan(req, res, next) {
  try {
    return res.status(200).json({ plan: await planService.getPlan(req.params.id) });
  } catch (error) {
    return next(error);
  }
}
