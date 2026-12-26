import * as taskService from '../services/task.service.js';

const respond = (handler) => async (req, res, next) => {
  try {
    const result = await handler(req);
    return res.status(result.status || 200).json(result.body);
  } catch (error) {
    return next(error);
  }
};

export const listTasks = respond(async (req) => ({ body: { tasks: await taskService.listTasks(req.query) } }));
export const createTask = respond(async (req) => ({
  status: 201,
  body: { task: await taskService.createTask(req.body) },
}));
export const getTask = respond(async (req) => ({ body: { task: await taskService.getTask(req.params.id) } }));
export const updateTask = respond(async (req) => ({
  body: { task: await taskService.updateTask(req.params.id, req.body) },
}));
export const completeTask = respond(async (req) => ({
  body: { task: await taskService.completeTask(req.params.id) },
}));
export const deleteTask = respond(async (req) => {
  await taskService.deleteTask(req.params.id);
  return { body: { message: 'Task deleted.' } };
});
