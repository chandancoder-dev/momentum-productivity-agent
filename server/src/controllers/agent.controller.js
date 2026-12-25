import { generateExecutionPlan } from '../services/sarvam.service.js';
import { AppError } from '../utils/appError.js';

function validatePlanInput(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError('Request body must be a JSON object.', {
      statusCode: 400,
      code: 'INVALID_INPUT',
    });
  }

  const rawGoal = body.goal;
  if (typeof rawGoal !== 'string') {
    throw new AppError('Please provide a goal as text.', {
      statusCode: 400,
      code: 'INVALID_INPUT',
    });
  }

  const goal = rawGoal.trim();
  if (goal.length < 3) {
    throw new AppError('Please describe your goal in at least 3 characters.', {
      statusCode: 400,
      code: 'INVALID_INPUT',
    });
  }
  if (goal.length > 1000) {
    throw new AppError('Goal must be 1,000 characters or fewer.', {
      statusCode: 400,
      code: 'INVALID_INPUT',
    });
  }

  let deadline = null;
  if (body.deadline !== undefined && body.deadline !== null && body.deadline !== '') {
    if (typeof body.deadline !== 'string') {
      throw new AppError('Deadline must be a date string or null.', {
        statusCode: 400,
        code: 'INVALID_INPUT',
      });
    }
    const trimmedDeadline = body.deadline.trim();
    if (trimmedDeadline.length > 60) {
      throw new AppError('Deadline value is too long.', {
        statusCode: 400,
        code: 'INVALID_INPUT',
      });
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmedDeadline)) {
      const parsedDate = Date.parse(`${trimmedDeadline}T00:00:00Z`);
      if (Number.isNaN(parsedDate)) {
        throw new AppError('Deadline must be a valid calendar date (YYYY-MM-DD).', {
          statusCode: 400,
          code: 'INVALID_INPUT',
        });
      }
    }
    deadline = trimmedDeadline;
  }

  let dailyAvailableMinutes = null;
  if (
    body.dailyAvailableMinutes !== undefined &&
    body.dailyAvailableMinutes !== null &&
    body.dailyAvailableMinutes !== ''
  ) {
    const minutes = Number(body.dailyAvailableMinutes);
    if (!Number.isInteger(minutes) || minutes < 15 || minutes > 720) {
      throw new AppError(
        'dailyAvailableMinutes must be a whole number between 15 and 720.',
        {
          statusCode: 400,
          code: 'INVALID_INPUT',
        },
      );
    }
    dailyAvailableMinutes = minutes;
  }

  return { goal, deadline, dailyAvailableMinutes };
}

export async function createAgentPlan(req, res, next) {
  try {
    const input = validatePlanInput(req.body);
    const result = await generateExecutionPlan(input);

    return res.status(200).json({
      plan: result.plan,
      meta: {
        model: result.model,
        generatedAt: result.generatedAt,
      },
    });
  } catch (error) {
    return next(error);
  }
}
