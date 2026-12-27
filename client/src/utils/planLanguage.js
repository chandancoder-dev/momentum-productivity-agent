const SUPPORTED_PLAN_LANGUAGES = new Set(['en-IN', 'kn-IN']);

export function getPlanLanguageCode(plan) {
  if (SUPPORTED_PLAN_LANGUAGES.has(plan?.languageCode)) return plan.languageCode;

  const planText = [
    plan?.planTitle,
    plan?.goalSummary,
    ...(Array.isArray(plan?.tasks)
      ? plan.tasks.flatMap((task) => [task?.title, task?.description])
      : []),
    plan?.nextAction,
    plan?.encouragement,
  ]
    .filter((value) => typeof value === 'string')
    .join(' ');

  return /[\u0C80-\u0CFF]/u.test(planText) ? 'kn-IN' : 'en-IN';
}

export function associatePlanLanguage(plan) {
  if (!plan || typeof plan !== 'object') return plan;
  return { ...plan, languageCode: getPlanLanguageCode(plan) };
}
