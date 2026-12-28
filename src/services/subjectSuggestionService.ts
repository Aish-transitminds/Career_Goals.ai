import { getAI, getGenerativeModel, GoogleAIBackend } from 'firebase/ai';
import { app } from './firebase';
import { generateWithModelFallback } from './atlasGeminiFallback';
import { GEMINI_FALLBACK_MODEL, GEMINI_MODEL, GEMINI_TIMEOUT_MS } from '../config/modelConfig';

export interface SubjectSuggestion {
  name: string;
  program: string;
  countryId: string;
  officialUrl: string;
  tuition: null;
  deadline: null;
}

const VALID_COUNTRIES = new Set(['usa', 'uk', 'canada', 'germany', 'australia', 'ireland']);

function isSubjectSuggestion(item: unknown): item is SubjectSuggestion {
  if (!item || typeof item !== 'object') return false;
  const suggestion = item as Record<string, unknown>;
  return typeof suggestion.name === 'string' &&
    typeof suggestion.program === 'string' &&
    typeof suggestion.countryId === 'string' &&
    VALID_COUNTRIES.has(suggestion.countryId) &&
    typeof suggestion.officialUrl === 'string' &&
    suggestion.officialUrl.startsWith('https://') &&
    suggestion.tuition === null &&
    suggestion.deadline === null;
}

/**
 * Asks Gemini, through Firebase AI Logic, for programmes to investigate.
 * Only the subject and the on-screen country filter are sent, never profile data.
 */
export async function getSubjectSuggestions(
  field: string,
  country: string
): Promise<SubjectSuggestion[]> {
  const ai = getAI(app, { backend: new GoogleAIBackend() });
  const prompt = `Suggest up to five real universities and specific real programs for the subject "${field}" and country filter "${country}". Return JSON only in this exact shape: {"suggestions":[{"name":"university name","program":"real program name","countryId":"usa|uk|canada|germany|australia|ireland","officialUrl":"https://official-university-domain/program-page","tuition":null,"deadline":null}]}. Use only official university URLs. Never include a tuition amount or deadline; those two values must always be null. If you cannot confidently identify real programs with official URLs, return fewer suggestions or an empty array.`;

  const generate = async (model: string) => {
    const result = await getGenerativeModel(
      ai,
      {
        model,
        generationConfig: { responseMimeType: 'application/json', temperature: 0.1, maxOutputTokens: 1400 },
      },
      { timeout: GEMINI_TIMEOUT_MS }
    ).generateContent(prompt);
    return result.response.text().trim();
  };

  let text: string;
  try {
    text = await generateWithModelFallback(
      () => generate(GEMINI_MODEL),
      () => generate(GEMINI_FALLBACK_MODEL)
    );
  } catch (error) {
    console.warn('[SubjectSuggestions] Gemini request failed:', error);
    throw new Error('AI suggestions are unavailable right now. Please try again later.');
  }
  if (!text) {
    throw new Error('Gemini returned an empty suggestions response.');
  }

  let parsed: { suggestions?: unknown };
  try {
    parsed = JSON.parse(text) as { suggestions?: unknown };
  } catch {
    throw new Error('Gemini returned suggestions in an invalid JSON format.');
  }
  if (!Array.isArray(parsed.suggestions)) {
    throw new Error('Gemini response is missing its suggestions list.');
  }

  return parsed.suggestions.filter(isSubjectSuggestion).slice(0, 5);
}
