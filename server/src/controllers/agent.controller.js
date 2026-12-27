import { generateExecutionPlan } from '../services/sarvam.service.js';
import { persistGeneratedPlan } from '../services/plan.service.js';
import { AppError } from '../utils/appError.js';
import { detectLanguageCode, normalizeLanguageCode } from '../utils/language.js';
import { classifyAgentIntent, getUnsupportedIntentMessage } from '../utils/agentIntent.js';
import {
  extractAvailabilityFromText,
  extractRequestedPlanDays,
  formatMinutesLabel,
  parseDurationToMinutes,
} from '../utils/duration.js';

const MIN_MINUTES = 15;
const MAX_DAILY_MINUTES = 1440;
const MAX_TOTAL_MINUTES = 20000;
const MAX_REFERENCE_MATERIAL_CHARS = 12000;

function hasValue(v) {
  return v !== undefined && v !== null && v !== '';
}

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
  let referenceMaterial = null;
  if (body.referenceMaterial !== undefined && body.referenceMaterial !== null) {
    if (typeof body.referenceMaterial !== 'string' || !body.referenceMaterial.trim()) {
      throw new AppError('Reference material must be non-empty text.', {
        statusCode: 400,
        code: 'INVALID_REFERENCE_MATERIAL',
      });
    }
    referenceMaterial = body.referenceMaterial.trim();
    if ([...referenceMaterial].length > MAX_REFERENCE_MATERIAL_CHARS) {
      throw new AppError(
        `Extracted material is longer than Momentum can safely plan from at once (${MAX_REFERENCE_MATERIAL_CHARS} characters). Review and shorten the material, then try again.`,
        { statusCode: 413, code: 'REFERENCE_MATERIAL_TOO_LONG' },
      );
    }
  }
  const requestedDays = extractRequestedPlanDays(goal);
  if (requestedDays && requestedDays > 30) {
    throw new AppError('Plans can cover up to 30 days. Please choose a shorter plan length.', {
      statusCode: 400,
      code: 'INVALID_PLAN_LENGTH',
    });
  }

  const suppliedLanguageCode = body.languageCode;
  const normalizedLanguageCode = suppliedLanguageCode
    ? normalizeLanguageCode(suppliedLanguageCode)
    : detectLanguageCode(goal);
  if (!normalizedLanguageCode) {
    throw new AppError(
      suppliedLanguageCode
        ? 'Choose one of the supported plan languages: English, Hindi, Bengali, Gujarati, Marathi, Tamil, Telugu, Kannada, Malayalam, Punjabi, or Odia.'
        : 'Momentum could not identify the input language. Choose English or Kannada and try again.',
      {
        statusCode: 400,
        code: suppliedLanguageCode ? 'UNSUPPORTED_LANGUAGE' : 'LANGUAGE_REQUIRED',
      },
    );
  }

  let deadline = null;
  if (hasValue(body.deadline)) {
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
  if (hasValue(body.dailyAvailableMinutes)) {
    const parsed = parseDurationToMinutes(body.dailyAvailableMinutes);
    if (parsed === null) {
      throw new AppError(
        'Could not understand the daily available time. Try formats like "90 minutes", "2.5 hours", or "1 hour 30 minutes".',
        { statusCode: 400, code: 'INVALID_INPUT' },
      );
    }
    if (parsed < MIN_MINUTES || parsed > MAX_DAILY_MINUTES) {
      throw new AppError(
        `Daily available time must be between ${MIN_MINUTES} minutes and 24 hours (${MAX_DAILY_MINUTES} minutes).`,
        { statusCode: 400, code: 'INVALID_INPUT' },
      );
    }
    dailyAvailableMinutes = parsed;
  }

  let totalAvailableMinutes = null;
  if (hasValue(body.totalAvailableMinutes)) {
    const parsed = parseDurationToMinutes(body.totalAvailableMinutes);
    if (parsed === null) {
      throw new AppError(
        'Could not understand the total available time. Try formats like "6 hours", "2.5 hours", or "90 minutes".',
        { statusCode: 400, code: 'INVALID_INPUT' },
      );
    }
    if (parsed < MIN_MINUTES || parsed > MAX_TOTAL_MINUTES) {
      throw new AppError(
        `Total available time must be between ${MIN_MINUTES} minutes and ${MAX_TOTAL_MINUTES} minutes.`,
        { statusCode: 400, code: 'INVALID_INPUT' },
      );
    }
    totalAvailableMinutes = parsed;
  }

  // If neither structured field was explicitly provided, detect natural-language duration in the prompt.
  if (dailyAvailableMinutes === null && totalAvailableMinutes === null) {
    const extracted = extractAvailabilityFromText(goal);
    if (extracted) {
      if (extracted.scope === 'daily') {
        if (extracted.minutes < MIN_MINUTES || extracted.minutes > MAX_DAILY_MINUTES) {
          throw new AppError(
            `Daily available time must be between ${MIN_MINUTES} minutes and 24 hours (${MAX_DAILY_MINUTES} minutes).`,
            { statusCode: 400, code: 'INVALID_INPUT' },
          );
        }
        dailyAvailableMinutes = extracted.minutes;
      } else if (extracted.scope === 'total') {
        if (extracted.minutes < MIN_MINUTES || extracted.minutes > MAX_TOTAL_MINUTES) {
          throw new AppError(
            `Total available time must be between ${MIN_MINUTES} minutes and ${MAX_TOTAL_MINUTES} minutes.`,
            { statusCode: 400, code: 'INVALID_INPUT' },
          );
        }
        totalAvailableMinutes = extracted.minutes;
      } else if (extracted.scope === 'ambiguous') {
        const label = formatMinutesLabel(extracted.minutes);
        return {
          needsClarification: true,
          clarificationQuestion: `Just to make sure I build a realistic schedule — do you mean ${label} total across your whole prep period, or ${label} per day?`,
          extractedMinutes: extracted.minutes,
          detectedScope: 'ambiguous',
          goal,
          languageCode: normalizedLanguageCode,
          requestedDays,
          deadline,
          dailyAvailableMinutes: null,
          totalAvailableMinutes: null,
        };
      }
    }
  }

  return {
    needsClarification: false,
    goal,
    referenceMaterial,
    languageCode: normalizedLanguageCode,
    requestedDays,
    deadline,
    dailyAvailableMinutes,
    totalAvailableMinutes,
  };
}

export async function createAgentPlan(req, res, next) {
  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      throw new AppError('Request body must be a JSON object.', {
        statusCode: 400,
        code: 'INVALID_INPUT',
      });
    }
    if (typeof req.body.goal !== 'string' || req.body.goal.trim().length < 3) {
      throw new AppError('Please describe your goal in at least 3 characters.', {
        statusCode: 400,
        code: 'INVALID_INPUT',
      });
    }
    if (req.body.goal.trim().length > 1000) {
      throw new AppError('Goal must be 1,000 characters or fewer.', {
        statusCode: 400,
        code: 'INVALID_INPUT',
      });
    }

    const intent = classifyAgentIntent(req.body?.goal, req.body?.languageCode);
    if (intent.intent !== 'productivity-plan') {
      return res.status(200).json({
        supported: false,
        intent: intent.intent,
        languageCode: intent.languageCode,
        message: getUnsupportedIntentMessage(intent.intent, intent.languageCode),
      });
    }

    const input = validatePlanInput(req.body);

    if (input.needsClarification) {
      return res.status(200).json({
        needsClarification: true,
        clarificationQuestion: input.clarificationQuestion,
        extractedMinutes: input.extractedMinutes,
        detectedScope: input.detectedScope,
        context: {
          goal: input.goal,
          languageCode: input.languageCode,
          deadline: input.deadline,
          dailyAvailableMinutes: null,
          totalAvailableMinutes: null,
        },
      });
    }

    const result = await generateExecutionPlan({
      goal: input.goal,
      referenceMaterial: input.referenceMaterial,
      languageCode: input.languageCode,
      requestedDays: input.requestedDays,
      deadline: input.deadline,
      dailyAvailableMinutes: input.dailyAvailableMinutes,
      totalAvailableMinutes: input.totalAvailableMinutes,
    });
    const saved = await persistGeneratedPlan(result, {
      idempotencyKey: req.get('Idempotency-Key'),
    });

    return res.status(200).json({
      plan: saved.plan,
      meta: {
        model: saved.model,
        generatedAt: saved.generatedAt,
        goalId: saved.goalId,
        planId: saved.planId,
        dailyAvailableMinutes: input.dailyAvailableMinutes,
        totalAvailableMinutes: input.totalAvailableMinutes,
        languageCode: saved.plan.languageCode,
      },
    });
  } catch (error) {
    return next(error);
  }
}
