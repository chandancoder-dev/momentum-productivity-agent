import { env } from '../config/env.js';
import { AppError } from '../utils/appError.js';

const ALLOWED_PRIORITIES = new Set(['high', 'medium', 'low']);

const SYSTEM_INSTRUCTION = `You are Momentum, an expert personal productivity agent focused on helping users stop procrastinating and make steady, realistic progress.

Your job is to convert the user's goal into a practical, structured execution plan.

Guidelines:
- Carefully understand the user's goal, optional deadline, and optional daily available time.
- Break large goals into small, concrete, manageable tasks that remove friction to starting.
- Prioritise high-impact tasks using "high", "medium", or "low".
- Give realistic time estimates in minutes (typically 15 to 120 minutes per task).
- Build an actionable day-by-day schedule starting from day 1.
- Never exceed the user's stated dailyAvailableMinutes on any single day when provided.
- Avoid unrealistic workloads or vague filler tasks.
- Recommend one clear, immediate first step in "nextAction".
- Provide one brief, grounded, non-cliché sentence in "encouragement".
- Respond in the same language as the user's goal when reasonably supported (keep JSON keys and priority enum values in English).
- If no deadline is provided, set "deadline" to null.
- Return only valid JSON matching the required schema.`;

const PLAN_JSON_SCHEMA = {
  name: 'momentum_execution_plan',
  strict: true,
  schema: {
    type: 'object',
    additionalProperties: false,
    required: [
      'goalSummary',
      'planTitle',
      'deadline',
      'tasks',
      'nextAction',
      'encouragement',
    ],
    properties: {
      goalSummary: {
        type: 'string',
        description: 'Short, clear description of the user goal.',
      },
      planTitle: {
        type: 'string',
        description: 'Personalised, concise title for the execution plan.',
      },
      deadline: {
        type: ['string', 'null'],
        description: 'Target deadline date string (e.g. YYYY-MM-DD) or null if not provided.',
      },
      tasks: {
        type: 'array',
        minItems: 1,
        maxItems: 25,
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['day', 'title', 'description', 'estimatedMinutes', 'priority'],
          properties: {
            day: {
              type: 'integer',
              minimum: 1,
              maximum: 365,
            },
            title: {
              type: 'string',
            },
            description: {
              type: 'string',
            },
            estimatedMinutes: {
              type: 'integer',
              minimum: 5,
              maximum: 480,
            },
            priority: {
              type: 'string',
              enum: ['high', 'medium', 'low'],
            },
          },
        },
      },
      nextAction: {
        type: 'string',
        description: 'The single clearest first task to start immediately.',
      },
      encouragement: {
        type: 'string',
        description: 'A brief, grounded motivational line.',
      },
    },
  },
};

function buildUserPrompt({ goal, deadline, dailyAvailableMinutes }) {
  const lines = [`Goal: ${goal}`];
  lines.push(`Deadline: ${deadline || 'Not specified'}`);
  lines.push(
    dailyAvailableMinutes
      ? `Daily available time: ${dailyAvailableMinutes} minutes per day`
      : 'Daily available time: Not specified (use a sustainable pace)',
  );
  lines.push(
    'Create a realistic, prioritised day-by-day execution plan strictly matching the JSON schema.',
  );
  return lines.join('\n');
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function parseJsonContent(rawContent) {
  if (typeof rawContent !== 'string' || !rawContent.trim()) {
    throw new AppError('The AI model returned an empty response. Please try again.', {
      statusCode: 502,
      code: 'INVALID_MODEL_RESPONSE',
    });
  }

  let text = rawContent.trim();
  // Strip markdown code fences if an upstream model wraps the JSON.
  if (text.startsWith('```')) {
    text = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }

  try {
    return JSON.parse(text);
  } catch {
    throw new AppError(
      'The AI model returned a response that could not be parsed as valid JSON.',
      {
        statusCode: 502,
        code: 'INVALID_MODEL_RESPONSE',
      },
    );
  }
}

function validatePlan(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new AppError('The generated plan format was invalid.', {
      statusCode: 502,
      code: 'INVALID_MODEL_RESPONSE',
    });
  }

  if (
    !isNonEmptyString(data.goalSummary) ||
    !isNonEmptyString(data.planTitle) ||
    !isNonEmptyString(data.nextAction) ||
    !isNonEmptyString(data.encouragement)
  ) {
    throw new AppError('The generated plan was missing required summary fields.', {
      statusCode: 502,
      code: 'INVALID_MODEL_RESPONSE',
    });
  }

  if (data.deadline !== null && typeof data.deadline !== 'string') {
    throw new AppError('The generated plan contained an invalid deadline field.', {
      statusCode: 502,
      code: 'INVALID_MODEL_RESPONSE',
    });
  }

  if (!Array.isArray(data.tasks) || data.tasks.length === 0) {
    throw new AppError('The generated plan did not include any actionable tasks.', {
      statusCode: 502,
      code: 'INVALID_MODEL_RESPONSE',
    });
  }

  const sanitizedTasks = data.tasks.map((task) => {
    if (!task || typeof task !== 'object') {
      throw new AppError('The generated plan contained an invalid task entry.', {
        statusCode: 502,
        code: 'INVALID_MODEL_RESPONSE',
      });
    }

    const day = Number(task.day);
    const estimatedMinutes = Number(task.estimatedMinutes);
    const priority = typeof task.priority === 'string' ? task.priority.toLowerCase() : '';

    if (
      !Number.isInteger(day) ||
      day < 1 ||
      !isNonEmptyString(task.title) ||
      !isNonEmptyString(task.description) ||
      !Number.isInteger(estimatedMinutes) ||
      estimatedMinutes < 5 ||
      estimatedMinutes > 480 ||
      !ALLOWED_PRIORITIES.has(priority)
    ) {
      throw new AppError('The generated plan contained invalid task fields.', {
        statusCode: 502,
        code: 'INVALID_MODEL_RESPONSE',
      });
    }

    return {
      day,
      title: task.title.trim(),
      description: task.description.trim(),
      estimatedMinutes,
      priority,
    };
  });

  sanitizedTasks.sort((a, b) => a.day - b.day);

  return {
    goalSummary: data.goalSummary.trim(),
    planTitle: data.planTitle.trim(),
    deadline: data.deadline ? data.deadline.trim() : null,
    tasks: sanitizedTasks,
    nextAction: data.nextAction.trim(),
    encouragement: data.encouragement.trim(),
  };
}

function mapUpstreamStatusError(status) {
  if (status === 401 || status === 403) {
    return new AppError(
      'Sarvam AI authentication failed. Check SARVAM_API_KEY in server/.env.',
      {
        statusCode: 502,
        code: 'SARVAM_AUTH_FAILED',
      },
    );
  }

  if (status === 402) {
    return new AppError(
      'Sarvam AI credits are insufficient to complete this request.',
      {
        statusCode: 429,
        code: 'SARVAM_CREDITS_EXHAUSTED',
      },
    );
  }

  if (status === 429) {
    return new AppError(
      'Sarvam AI rate limit reached. Please wait a moment and try again.',
      {
        statusCode: 429,
        code: 'SARVAM_RATE_LIMITED',
      },
    );
  }

  if (status >= 500) {
    return new AppError(
      'Sarvam AI is temporarily unavailable. Please try again shortly.',
      {
        statusCode: 502,
        code: 'SARVAM_UNAVAILABLE',
      },
    );
  }

  return new AppError(
    `Sarvam AI could not process this request (upstream status ${status}).`,
    {
      statusCode: 502,
      code: 'SARVAM_REQUEST_FAILED',
    },
  );
}

/**
 * Calls Sarvam Chat Completions V2 (sarvam-105b) with strict JSON Schema output
 * and validates the returned execution plan before returning it to controllers.
 */
export async function generateExecutionPlan({
  goal,
  deadline = null,
  dailyAvailableMinutes = null,
}) {
  if (!env.sarvamApiKey) {
    throw new AppError(
      'Sarvam AI is not configured on the server. Add SARVAM_API_KEY to server/.env and restart the backend.',
      {
        statusCode: 503,
        code: 'SARVAM_API_KEY_MISSING',
      },
    );
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), env.sarvamTimeoutMs);

  let response;
  try {
    response = await fetch(env.sarvamEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-subscription-key': env.sarvamApiKey,
      },
      body: JSON.stringify({
        model: env.sarvamModelId,
        messages: [
          { role: 'system', content: SYSTEM_INSTRUCTION },
          {
            role: 'user',
            content: buildUserPrompt({ goal, deadline, dailyAvailableMinutes }),
          },
        ],
        response_format: {
          type: 'json_schema',
          json_schema: PLAN_JSON_SCHEMA,
        },
        temperature: 0.4,
        max_tokens: 4096,
      }),
      signal: controller.signal,
    });
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw new AppError(
        'The request to Sarvam AI timed out. Please try again with a simpler goal or retry shortly.',
        {
          statusCode: 504,
          code: 'SARVAM_TIMEOUT',
        },
      );
    }

    throw new AppError(
      'Unable to reach Sarvam AI right now. Check your network connection and try again.',
      {
        statusCode: 502,
        code: 'SARVAM_UNAVAILABLE',
      },
    );
  } finally {
    clearTimeout(timeoutId);
  }

  if (!response.ok) {
    throw mapUpstreamStatusError(response.status);
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new AppError('Sarvam AI returned an unreadable response.', {
      statusCode: 502,
      code: 'INVALID_MODEL_RESPONSE',
    });
  }

  const messageContent = payload?.choices?.[0]?.message?.content;
  const parsed = parseJsonContent(messageContent);
  const plan = validatePlan(parsed);

  return {
    plan,
    model: payload?.model || env.sarvamModelId,
    generatedAt: new Date().toISOString(),
  };
}
