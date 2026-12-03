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
    /(water|leak|drip|pipe|sink|drain|toilet|shower|flood|air\s*con|\bac\b|faucet|ceiling)/.test(
      text,
    )
  ) {
    category = 'plumbing';
  } else if (
    /(spark|electric|wire|outlet|socket|power|breaker|shock|lamp|light|fan|bulb|burn)/.test(
      text,
    )
  ) {
    category = 'electrical';
  } else if (
    /(wi-?fi|internet|network|router|ethernet|signal|connection|lan)/.test(text)
  ) {
    category = 'internet';
  } else if (
    /(chair|desk|table|bed|locker|door|hinge|drawer|wardrobe|window|shelf)/.test(
      text,
    )
  ) {
    category = 'furniture';
  }

  let priority: TriagePriority = 'medium';
  let reason = `Matched ${category} maintenance keywords.`;

  if (
    /(rapidly|flood|burst|spark|burning|smoke|fire|shock|exposed wire|unusable|overflow|emergency|urgent)/.test(
      text,
    )
  ) {
    priority = 'urgent';
    reason = `Detected urgent safety or property-damage hazard (${category}).`;
  } else if (
    /(leak|no power|broken lock|cannot lock|no internet|outage|dripping|completely dead)/.test(
      text,
    )
  ) {
    priority = 'high';
    reason = `Detected high-impact room disruption (${category}).`;
  } else if (/(minor|squeak|scratch|cosmetic|loose screw|slightly)/.test(text)) {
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
              'You triage university dorm maintenance issues. Reply with strictly valid JSON matching {"category":"electrical|plumbing|furniture|internet|other","priority":"low|medium|high|urgent","reason":"short explanation"}. Mark active water leaks, electrical sparks, burning smells, or safety hazards as urgent.',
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

    const parsedJson: unknown = JSON.parse(extractJsonText(rawContent));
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
