import { env } from '../config/env.js';
import { AppError } from '../utils/appError.js';

const ALLOWED_PRIORITIES = new Set(['high', 'medium', 'low']);
const MAX_ATTEMPTS = 2;

const SYSTEM_INSTRUCTION = `You are Momentum, an expert personal productivity agent that helps users stop procrastinating and make steady, realistic progress.

Convert the user's goal into a practical, structured execution plan returned as a SINGLE valid JSON object.

REQUIRED JSON SHAPE (every field is required and MUST be non-empty except deadline which may be null):
{
  "goalSummary": "1 concise sentence restating what the user wants to accomplish",
  "planTitle": "Short, clear, personalized title (3 to 8 words)",
  "deadline": "YYYY-MM-DD string if the user supplied one, otherwise null",
  "tasks": [
    {
      "day": 1,
      "title": "Specific, actionable task title (4+ words)",
      "description": "Concrete instructions explaining exactly what to do (1-2 sentences)",
      "estimatedMinutes": 60,
      "priority": "high"
    }
  ],
  "nextAction": "The single clearest first step the user can start in the next 5 minutes",
  "encouragement": "One brief, grounded sentence of encouragement"
}

STRICT RULES:
- Return ONLY the raw JSON object. No markdown fences, no commentary, no trailing blank lines.
- NEVER leave "goalSummary", "planTitle", "nextAction", "encouragement", task "title", or task "description" empty or as placeholders ("...", "Task 1", "Description of Task 1").
- If the user's goal is broad (e.g. "Help me plan my goal."), generate a practical 3 to 5 day goal-planning starter plan that walks them through clarifying the goal, choosing milestones, scheduling deep-work blocks, and executing step 1.
- Create between 3 and 7 concrete, realistic tasks ordered from day 1 upward.
- "priority" must be exactly "high", "medium", or "low".
- "estimatedMinutes" must be an integer between 15 and 240.
- Never exceed the user's stated dailyAvailableMinutes on any single day when provided.
- If no deadline is provided, set "deadline" to null. Do NOT invent a deadline.
- Keep JSON keys and priority values in English; match the user's language for text values when appropriate.`;

function computeRemainingDays(deadline) {
  if (!deadline || !/^\d{4}-\d{2}-\d{2}$/.test(deadline)) return null;
  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const targetUtc = Date.parse(`${deadline}T00:00:00Z`);
  if (Number.isNaN(targetUtc)) return null;
  const diffDays = Math.ceil((targetUtc - todayUtc) / 86400000);
  return diffDays >= 1 ? Math.min(diffDays, 60) : 1;
}

function buildUserPrompt({
  goal,
  deadline,
  dailyAvailableMinutes,
  totalAvailableMinutes,
}) {
  const lines = [`Goal: ${goal}`];
  lines.push(`Deadline: ${deadline || 'Not specified (set deadline to null)'}`);

  if (dailyAvailableMinutes) {
    lines.push(
      `Daily available time: ${dailyAvailableMinutes} minutes per day (do not exceed this on any single day)`,
    );
  } else if (totalAvailableMinutes) {
    const remainingDays = computeRemainingDays(deadline);
    if (remainingDays) {
      const approxPerDay = Math.max(15, Math.floor(totalAvailableMinutes / remainingDays));
      lines.push(
        `TOTAL available time across the entire period before the deadline: ${totalAvailableMinutes} minutes total (NOT per day). Distribute these ${totalAvailableMinutes} minutes realistically across up to ${remainingDays} day(s) (~${approxPerDay} min/day). The SUM of estimatedMinutes across ALL tasks MUST NOT exceed ${totalAvailableMinutes}.`,
      );
    } else {
      lines.push(
        `TOTAL available time across the entire plan: ${totalAvailableMinutes} minutes total (NOT per day). The SUM of estimatedMinutes across ALL tasks MUST NOT exceed ${totalAvailableMinutes}.`,
      );
    }
  } else {
    lines.push(
      'Daily available time: Not specified (use a sustainable 60 to 120 minutes per day)',
    );
  }

  lines.push('Generate the complete JSON execution plan with all required non-empty fields.');
  return lines.join('\n');
}

function isMeaningfulString(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (trimmed.length === 0) return false;
  if (trimmed === '...' || trimmed === '…') return false;
  if (/^task\s+\d+$/i.test(trimmed)) return false;
  if (/^description of task\s+\d+$/i.test(trimmed)) return false;
  return true;
}

function parseJsonContent(rawContent) {
  if (typeof rawContent !== 'string' || !rawContent.trim()) {
    return {
      ok: false,
      error: 'The AI model returned an empty response.',
      missingFields: ['response'],
    };
  }

  let text = rawContent.trim();
  if (text.startsWith('```')) {
    text = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }

  // Extract outermost JSON object if surrounded by extra text.
  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    text = text.slice(firstBrace, lastBrace + 1);
  }

  try {
    return { ok: true, data: JSON.parse(text) };
  } catch (error) {
    return {
      ok: false,
      error: `Model response could not be parsed as valid JSON (${error.message}).`,
      missingFields: ['valid_json'],
    };
  }
}

function validatePlan(data, { requestedDeadline = null } = {}) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return {
      ok: false,
      error: 'Generated plan was not a JSON object.',
      missingFields: ['plan_object'],
    };
  }

  const missingSummaryFields = [];
  if (!isMeaningfulString(data.goalSummary)) missingSummaryFields.push('goalSummary');
  if (!isMeaningfulString(data.planTitle)) missingSummaryFields.push('planTitle');
  if (!isMeaningfulString(data.nextAction)) missingSummaryFields.push('nextAction');
  if (!isMeaningfulString(data.encouragement)) missingSummaryFields.push('encouragement');

  if (missingSummaryFields.length > 0) {
    return {
      ok: false,
      error: `Generated plan was missing meaningful summary fields: ${missingSummaryFields.join(', ')}.`,
      missingFields: missingSummaryFields,
    };
  }

  if (!Array.isArray(data.tasks) || data.tasks.length === 0) {
    return {
      ok: false,
      error: 'Generated plan did not include any actionable tasks.',
      missingFields: ['tasks'],
    };
  }

  const sanitizedTasks = [];
  for (let i = 0; i < data.tasks.length; i += 1) {
    const task = data.tasks[i];
    if (!task || typeof task !== 'object') {
      continue;
    }

    const day = Number(task.day);
    const estimatedMinutes = Number(task.estimatedMinutes);
    const rawPriority = typeof task.priority === 'string' ? task.priority.trim().toLowerCase() : 'medium';
    const priority = ALLOWED_PRIORITIES.has(rawPriority) ? rawPriority : 'medium';

    if (
      !Number.isInteger(day) ||
      day < 1 ||
      !isMeaningfulString(task.title) ||
      !isMeaningfulString(task.description) ||
      !Number.isFinite(estimatedMinutes) ||
      estimatedMinutes < 5 ||
      estimatedMinutes > 480
    ) {
      return {
        ok: false,
        error: `Task entry #${i + 1} had invalid or missing fields.`,
        missingFields: [`tasks[${i}]`],
      };
    }

    sanitizedTasks.push({
      day,
      title: task.title.trim(),
      description: task.description.trim(),
      estimatedMinutes: Math.round(estimatedMinutes),
      priority,
    });
  }

  if (sanitizedTasks.length === 0) {
    return {
      ok: false,
      error: 'Generated plan did not include any valid tasks.',
      missingFields: ['tasks'],
    };
  }

  sanitizedTasks.sort((a, b) => a.day - b.day);

  // Never invent a deadline when the user did not supply one.
  let normalizedDeadline = null;
  if (typeof data.deadline === 'string' && data.deadline.trim().length > 0) {
    const candidate = data.deadline.trim();
    if (!/^not specified|none|null|n\/a$/i.test(candidate)) {
      normalizedDeadline = requestedDeadline ? candidate : null;
    }
  } else if (requestedDeadline) {
    normalizedDeadline = requestedDeadline;
  }

  return {
    ok: true,
    plan: {
      goalSummary: data.goalSummary.trim(),
      planTitle: data.planTitle.trim(),
      deadline: normalizedDeadline,
      tasks: sanitizedTasks,
      nextAction: data.nextAction.trim(),
      encouragement: data.encouragement.trim(),
    },
  };
}

function mapUpstreamStatusError(status) {
  if (status === 401 || status === 403) {
    return new AppError(
      'Sarvam AI authentication failed. Check SARVAM_API_KEY in server/.env.',
      { statusCode: 502, code: 'SARVAM_AUTH_FAILED' },
    );
  }
  if (status === 402) {
    return new AppError(
      'Sarvam AI credits are insufficient to complete this request.',
      { statusCode: 429, code: 'SARVAM_CREDITS_EXHAUSTED' },
    );
  }
  if (status === 429) {
    return new AppError(
      'Sarvam AI rate limit reached. Please wait a moment and try again.',
      { statusCode: 429, code: 'SARVAM_RATE_LIMITED' },
    );
  }
  if (status >= 500) {
    return new AppError(
      'Sarvam AI is temporarily unavailable. Please try again shortly.',
      { statusCode: 502, code: 'SARVAM_UNAVAILABLE' },
    );
  }
  return new AppError(
    `Sarvam AI could not process this request (upstream status ${status}).`,
    { statusCode: 502, code: 'SARVAM_REQUEST_FAILED' },
  );
}

async function callSarvamChat(messages) {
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
        messages,
        response_format: { type: 'json_object' },
        temperature: 0.3,
        max_tokens: 4096,
      }),
      signal: controller.signal,
    });
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw new AppError(
        'The request to Sarvam AI timed out. Please try again with a more specific goal or retry shortly.',
        { statusCode: 504, code: 'SARVAM_TIMEOUT' },
      );
    }
    throw new AppError(
      'Unable to reach Sarvam AI right now. Check your network connection and try again.',
      { statusCode: 502, code: 'SARVAM_UNAVAILABLE' },
    );
  } finally {
    clearTimeout(timeoutId);
  }

  if (!response.ok) {
    if (env.nodeEnv === 'development') {
      console.warn(`[sarvam] chat completion rejected with HTTP ${response.status}`);
    }
    throw mapUpstreamStatusError(response.status);
  }

  try {
    return await response.json();
  } catch {
    throw new AppError('Sarvam AI returned an unreadable response.', {
      statusCode: 502,
      code: 'INVALID_MODEL_RESPONSE',
    });
  }
}

/**
 * Calls Sarvam Chat Completions V2 (sarvam-105b) in JSON mode, validates the
 * response contract, and retries once with a focused correction message if
 * the model returns incomplete or truncated output.
 */
export async function generateExecutionPlan({
  goal,
  deadline = null,
  dailyAvailableMinutes = null,
  totalAvailableMinutes = null,
}) {
  if (!env.sarvamApiKey) {
    throw new AppError(
      'Sarvam AI is not configured on the server. Add SARVAM_API_KEY to server/.env and restart the backend.',
      { statusCode: 503, code: 'SARVAM_API_KEY_MISSING' },
    );
  }

  const baseMessages = [
    { role: 'system', content: SYSTEM_INSTRUCTION },
    {
      role: 'user',
      content: buildUserPrompt({
        goal,
        deadline,
        dailyAvailableMinutes,
        totalAvailableMinutes,
      }),
    },
  ];

  let lastFailure = null;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    const messages =
      attempt === 1
        ? baseMessages
        : [
            ...baseMessages,
            {
              role: 'user',
              content: `Your previous response could not be accepted (${lastFailure.error}). Please return a complete, compact JSON object containing non-empty "goalSummary", "planTitle", "tasks" (3 to 6 concrete tasks with real titles and descriptions), "nextAction", and "encouragement". No blank lines or placeholders.`,
            },
          ];

    const payload = await callSarvamChat(messages);
    const choice = payload?.choices?.[0];
    const finishReason = choice?.finish_reason || 'unknown';
    const rawContent = choice?.message?.content;

    const parsedResult = parseJsonContent(rawContent);
    if (!parsedResult.ok) {
      lastFailure = parsedResult;
      console.warn(
        `[sarvam.service] attempt=${attempt}/${MAX_ATTEMPTS} finish_reason=${finishReason} parse_error="${parsedResult.error}"`,
      );
      continue;
    }

    const validationResult = validatePlan(parsedResult.data, {
      requestedDeadline: deadline,
    });

    if (!validationResult.ok) {
      lastFailure = validationResult;
      console.warn(
        `[sarvam.service] attempt=${attempt}/${MAX_ATTEMPTS} finish_reason=${finishReason} invalid_fields=[${validationResult.missingFields.join(',')}]`,
      );
      continue;
    }

    return {
      plan: validationResult.plan,
      model: payload?.model || env.sarvamModelId,
      generatedAt: new Date().toISOString(),
    };
  }

  throw new AppError(
    `Sarvam AI could not produce a complete plan (${lastFailure?.missingFields?.join(', ') || 'invalid format'}). Please try again or add more detail to your goal.`,
    { statusCode: 502, code: 'INVALID_MODEL_RESPONSE' },
  );
}
