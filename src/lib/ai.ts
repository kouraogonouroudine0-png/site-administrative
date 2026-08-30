/**
 * Appel au modèle de langage, côté serveur uniquement.
 *
 * Deux fournisseurs sont gérés :
 * - "openai"    : toute passerelle compatible OpenAI (UnoRouter, OpenAI, OpenRouter…),
 *                 via POST {baseUrl}/chat/completions. Pas de recherche web.
 * - "anthropic" : API Anthropic native, avec son outil de recherche web.
 */

export type AiProvider = 'openai' | 'anthropic';

export interface AiConfig {
  provider: AiProvider;
  baseUrl: string;
  apiKey: string;
  model: string;
  /** La recherche web n'est disponible que sur l'API Anthropic native. */
  webSearch: boolean;
}

export class AiConfigError extends Error {}

export function getAiConfig(): AiConfig {
  const provider = (process.env.AI_PROVIDER || 'openai').toLowerCase() as AiProvider;

  if (provider !== 'openai' && provider !== 'anthropic') {
    throw new AiConfigError("AI_PROVIDER doit valoir 'openai' ou 'anthropic'.");
  }

  const apiKey = process.env.AI_API_KEY || process.env.ANTHROPIC_API_KEY || '';
  if (!apiKey) {
    throw new AiConfigError('Clé AI_API_KEY absente sur le serveur.');
  }

  const model = process.env.AI_MODEL || process.env.ANTHROPIC_MODEL || 'claude-sonnet-5';

  const baseUrl = (
    process.env.AI_BASE_URL ||
    (provider === 'anthropic' ? 'https://api.anthropic.com' : 'https://api.openai.com/v1')
  ).replace(/\/+$/, '');

  const webSearch = provider === 'anthropic' && process.env.AI_WEB_SEARCH !== '0';

  return { provider, baseUrl, apiKey, model, webSearch };
}

/** Erreur renvoyée par le fournisseur, avec son code HTTP. */
export class AiCallError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function callOpenAiCompatible(
  config: AiConfig,
  system: string,
  user: string,
): Promise<string> {
  const response = await fetch(`${config.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      max_tokens: 4000,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    }),
  });

  if (!response.ok) {
    const detail = await response.text();
    console.error('AI gateway error', response.status, detail.slice(0, 500));
    throw new AiCallError(`Le service d’analyse a répondu ${response.status}.`, 502);
  }

  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };

  const text = payload.choices?.[0]?.message?.content;
  if (!text) throw new AiCallError('Réponse vide du modèle.', 502);
  return text;
}

async function callAnthropic(config: AiConfig, system: string, user: string): Promise<string> {
  const response = await fetch(`${config.baseUrl}/v1/messages`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': config.apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: config.model,
      max_tokens: 4000,
      system,
      messages: [{ role: 'user', content: user }],
      ...(config.webSearch
        ? { tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 5 }] }
        : {}),
    }),
  });

  if (!response.ok) {
    const detail = await response.text();
    console.error('Anthropic API error', response.status, detail.slice(0, 500));
    throw new AiCallError(`Le service d’analyse a répondu ${response.status}.`, 502);
  }

  const payload = (await response.json()) as {
    content?: Array<{ type: string; text?: string }>;
  };

  // La réponse mêle blocs de recherche web et blocs de texte : on ne garde que le texte.
  const text = (payload.content ?? [])
    .filter((block) => block.type === 'text' && typeof block.text === 'string')
    .map((block) => block.text as string)
    .join('\n');

  if (!text) throw new AiCallError('Réponse vide du modèle.', 502);
  return text;
}

/** Envoie le prompt et renvoie le texte brut de la réponse. */
export async function callModel(config: AiConfig, system: string, user: string): Promise<string> {
  try {
    return config.provider === 'anthropic'
      ? await callAnthropic(config, system, user)
      : await callOpenAiCompatible(config, system, user);
  } catch (err) {
    if (err instanceof AiCallError) throw err;
    console.error('AI call failed', err);
    throw new AiCallError('Service d’analyse injoignable.', 502);
  }
}
