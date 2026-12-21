import { env, configured } from '../config/env.js';

function providerError(message, code = 'AI_PROVIDER_ERROR', status = 502) {
  const error = new Error(message);
  error.code = code;
  error.status = status;
  return error;
}

async function callGemini(apiKey, model, contents) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      contents,
      generationConfig: { temperature: 0.7, maxOutputTokens: 1200 }
    },)
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = payload?.error?.message || `Gemini returned HTTP ${response.status}`;
    const error = providerError(detail, 'GEMINI_REQUEST_FAILED', response.status === 429 ? 429 : 502);
    error.retryable = response.status === 429 || response.status >= 500;
    throw error;
  }
  const text = payload?.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('').trim();
  if (!text) throw providerError('Gemini returned no text content. Try again with a shorter message.', 'GEMINI_EMPTY_RESPONSE');
  return text;
}

export async function generateReply({ message, history = [], language = 'auto' }) {
  if (!configured.gemini) {
    throw providerError('Gemini is not configured. Add GEMINI_API_KEY in the private backend environment before sending AI messages.', 'GEMINI_NOT_CONFIGURED', 503);
  }
  const contents = [
    { role: 'user', parts: [{ text: `You are ZELQIO, an honest multilingual AI assistant created by Muhammad Rafay Abubakar under MRA Digital. Reply in the user’s language when possible. Requested language preference: ${language}. Do not claim to have performed actions you did not perform.\n\nUser message: ${message}` }] },
    ...history.slice(-8).map((item) => ({ role: item.role === 'assistant' ? 'model' : 'user', parts: [{ text: item.content }] }))
  ];
  try {
    return await callGemini(env.geminiApiKey, env.geminiModel, contents);
  } catch (error) {
    if (configured.geminiFallback && error.retryable) {
      return callGemini(env.geminiFallbackApiKey, env.geminiFallbackModel, contents);
    }
    throw error;
  }
}
