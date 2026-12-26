import * as goalService from '../services/goal.service.js';

const respond = (handler) => async (req, res, next) => {
  try {
    const result = await handler(req);
    return res.status(result.status || 200).json(result.body);
  } catch (error) {
    return next(error);
  }
};

export const listGoals = respond(async () => ({ body: { goals: await goalService.listGoals() } }));
export const createGoal = respond(async (req) => ({
  status: 201,
  body: { goal: await goalService.createGoal(req.body) },
}));
export const getGoal = respond(async (req) => ({ body: { goal: await goalService.getGoal(req.params.id) } }));
export const updateGoal = respond(async (req) => ({
  body: { goal: await goalService.updateGoal(req.params.id, req.body) },
}));
export const deleteGoal = respond(async (req) => {
  await goalService.deleteGoal(req.params.id);
  return { body: { message: 'Goal deleted.' } };
});
