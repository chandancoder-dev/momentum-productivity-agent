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

export async function deletePlan(req, res, next) {
  try {
    const result = await planService.deletePlan(req.params.id);
    return res.status(200).json({
      message: 'Saved plan deleted.',
      planId: result.planId,
      deletedTasks: result.deletedTasks,
      deletedGoal: result.deletedGoal,
    });
  } catch (error) {
    return next(error);
  }
}
