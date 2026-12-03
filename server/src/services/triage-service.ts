import {
  triageLlmResponseSchema,
  type TriageCategory,
  type TriagePriority,
} from '../schemas/triage-schema.js';

export interface TriageSuggestion {
  category: TriageCategory;
  priority: TriagePriority;
  reason: string;
  source: 'llm' | 'heuristic';
}

export class TriageUnavailableError extends Error {
  readonly statusCode = 503;

  constructor(message = 'Auto-triage unavailable; please choose manually') {
    super(message);
    this.name = 'TriageUnavailableError';
  }
}

const LLM_TIMEOUT_MS = 4500;

interface ChatCompletionPayload {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
}

function extractJsonText(rawContent: string): string {
  const trimmed = rawContent.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return fenced?.[1]?.trim() ?? trimmed;
}

function classifyWithRules(description: string): TriageSuggestion {
  const text = description.toLowerCase();

  let category: TriageCategory = 'other';
  if (
    /\b(spark|sparks|sparking|electric|electrical|wire|wiring|outlet|socket|power|breaker|shock|lamp|light|lights|fan|bulb|burn|burning)\b/.test(
      text,
    )
  ) {
    category = 'electrical';
  } else if (
    /\b(water|leak|leaks|leaking|drip|dripping|pipe|sink|drain|toilet|shower|flood|flooding|air\s*con|ac|faucet)\b/.test(
      text,
    )
  ) {
    category = 'plumbing';
  } else if (
    /\b(wi-?fi|internet|network|router|ethernet|signal|connection|lan)\b/.test(
      text,
    )
  ) {
    category = 'internet';
  } else if (
    /\b(chair|desk|table|bed|locker|door|hinge|drawer|wardrobe|window|shelf)\b/.test(
      text,
    )
  ) {
    category = 'furniture';
  }

  let priority: TriagePriority = 'medium';
  let reason = `Matched ${category} maintenance keywords.`;

  if (
    /\b(rapidly|flood|flooding|burst|spark|sparks|sparking|burning|smoke|fire|shock|unusable|overflow|emergency|urgent)\b|exposed wire/.test(
      text,
    )
  ) {
    priority = 'urgent';
    reason = `Detected urgent safety or property-damage hazard (${category}).`;
  } else if (
    /\b(leak|leaks|leaking|outage|dripping)\b|no power|broken lock|cannot lock|no internet|completely dead/.test(
      text,
    )
  ) {
    priority = 'high';
    reason = `Detected high-impact room disruption (${category}).`;
  } else if (
    /\b(minor|squeak|scratch|cosmetic|slightly)\b|loose screw/.test(text)
  ) {
    priority = 'low';
    reason = `Detected minor non-urgent issue (${category}).`;
  }

  return {
    category,
    priority,
    reason,
    source: 'heuristic',
  };
}

async function callExternalLlm(
  description: string,
  apiKey: string,
): Promise<TriageSuggestion> {
  const apiUrl =
    process.env.LLM_API_URL?.trim() ||
    'https://api.openai.com/v1/chat/completions';
  const model = process.env.LLM_MODEL?.trim() || 'gpt-4o-mini';

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(apiUrl);
  } catch {
    throw new TriageUnavailableError();
  }
  if (parsedUrl.protocol !== 'https:') {
    throw new TriageUnavailableError();
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), LLM_TIMEOUT_MS);

  try {
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        temperature: 0,
        messages: [
          {
            role: 'system',
            content:
              'You triage university dorm maintenance issues. Reply with strictly valid JSON matching {"category":"electrical|plumbing|furniture|internet|other","priority":"low|medium|high|urgent","reason":"short explanation under 200 characters"}. Mark active water leaks, electrical sparks, burning smells, or safety hazards as urgent.',
          },
          {
            role: 'user',
            content: description,
          },
        ],
      }),
    });

    if (!response.ok) {
      throw new TriageUnavailableError();
    }

    const payload = (await response.json()) as ChatCompletionPayload;
    const rawContent = payload.choices?.[0]?.message?.content;
    if (!rawContent) {
      throw new TriageUnavailableError();
    }

    const parsedJson = JSON.parse(extractJsonText(rawContent)) as Record<
      string,
      unknown
    >;
    if (
      typeof parsedJson === 'object' &&
      parsedJson !== null &&
      typeof parsedJson.reason === 'string' &&
      parsedJson.reason.trim().length > 240
    ) {
      parsedJson.reason = `${parsedJson.reason.trim().slice(0, 237)}...`;
    }

    const validated = triageLlmResponseSchema.safeParse(parsedJson);
    if (!validated.success) {
      throw new TriageUnavailableError();
    }

    return {
      ...validated.data,
      source: 'llm',
    };
  } catch (err) {
    if (err instanceof TriageUnavailableError) {
      throw err;
    }
    throw new TriageUnavailableError();
  } finally {
    clearTimeout(timeout);
  }
}

export async function triageRequestDescription(
  description: string,
): Promise<TriageSuggestion> {
  const apiKey = process.env.LLM_API_KEY?.trim();
  if (apiKey) {
    return callExternalLlm(description, apiKey);
  }
  return classifyWithRules(description);
}
