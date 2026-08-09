/**
 * Gemini AI Service
 *
 * Skeleton service for future Gemini AI integration.
 * All API calls go through this Netlify Function service
 * so the API key is never exposed to the frontend.
 *
 * Future use cases:
 * - Auto-summarize order notes
 * - AI-assisted status suggestions
 * - Generate reports from order data
 */

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta';

export interface GeminiTextRequest {
  prompt: string;
  maxTokens?: number;
  temperature?: number;
}

export interface GeminiTextResponse {
  text: string;
  tokenCount?: number;
}

/**
 * Generate text using Gemini API
 * Requires GEMINI_API_KEY environment variable
 */
export async function generateText(request: GeminiTextRequest): Promise<GeminiTextResponse> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured.');
  }

  const model = 'gemini-1.5-flash'; // Use faster/cheaper model by default
  const url = `${GEMINI_API_BASE}/models/${model}:generateContent?key=${apiKey}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: request.prompt }] }],
      generationConfig: {
        temperature: request.temperature ?? 0.7,
        maxOutputTokens: request.maxTokens ?? 1024,
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API error: ${response.status} - ${errText}`);
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const data = await response.json() as any;
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  const tokenCount = data?.usageMetadata?.totalTokenCount;

  return { text, tokenCount };
}

/**
 * Check if Gemini is available (API key configured)
 */
export function isGeminiAvailable(): boolean {
  return !!process.env.GEMINI_API_KEY;
}
