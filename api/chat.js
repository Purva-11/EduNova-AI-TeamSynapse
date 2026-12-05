const MODEL = 'gemini-4-hydrogen';
const MAX_MESSAGE_LENGTH = 2000;
const MAX_HISTORY_LENGTH = 10;
const RATE_LIMIT = 20;
const RATE_WINDOW_MS = 60 * 1000;
const ipRequests = new Map();
let requestsSinceCleanup = 0;

function sendJson(res, status, body) {
  return res.status(status).json(body);
}

function getClientIp(req) {
  const forwardedFor = req.headers['x-forwarded-for'];
  const ip = Array.isArray(forwardedFor)
    ? forwardedFor[0]
    : typeof forwardedFor === 'string'
      ? forwardedFor.split(',')[0].trim()
      : '';
  return ip || req.socket?.remoteAddress || 'unknown';
}

function isRateLimited(ip) {
  const now = Date.now();
  const record = ipRequests.get(ip);
  if (!record || now - record.startedAt >= RATE_WINDOW_MS) {
    ipRequests.set(ip, { startedAt: now, count: 1 });
  } else if (record.count >= RATE_LIMIT) {
    return true;
  } else {
    record.count += 1;
  }

  requestsSinceCleanup += 1;
  if (requestsSinceCleanup >= 100) {
    for (const [address, entry] of ipRequests) {
      if (now - entry.startedAt >= RATE_WINDOW_MS) ipRequests.delete(address);
    }
    requestsSinceCleanup = 0;
  }
  return false;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJson(res, 405, { error: 'Method not allowed.' });
  }

  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return sendJson(res, 400, { error: 'Request body must be a JSON object.' });
  }
  const message = body.message;
  const history = body.history === undefined ? [] : body.history;
  const systemInstruction = body.systemInstruction;
  if (typeof message !== 'string' || !message.trim()) {
    return sendJson(res, 400, { error: 'Enter a message to continue.' });
  }
  if (message.length > MAX_MESSAGE_LENGTH) {
    return sendJson(res, 400, { error: 'Messages must be 2000 characters or fewer.' });
  }
  if (!Array.isArray(history) || history.length > MAX_HISTORY_LENGTH) {
    return sendJson(res, 400, { error: 'Chat history is invalid.' });
  }
  if (history.some(item =>
    !item ||
    !['user', 'assistant'].includes(item.role) ||
    typeof item.text !== 'string' ||
    item.text.length > MAX_MESSAGE_LENGTH
  )) {
    return sendJson(res, 400, { error: 'Chat history is invalid.' });
  }
  if (systemInstruction !== undefined &&
      (typeof systemInstruction !== 'string' || systemInstruction.length > 500)) {
    return sendJson(res, 400, { error: 'Tutor settings are invalid.' });
  }

  if (isRateLimited(getClientIp(req))) {
    return sendJson(res, 429, { error: 'You are sending messages too quickly. Please try again in a minute.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return sendJson(res, 503, { error: 'The tutor is not configured yet. Please try again later.' });
  }

  const contents = history.map(item => ({
    role: item.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: item.text }]
  }));
  contents.push({ role: 'user', parts: [{ text: message.trim() }] });

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey
        },
        body: JSON.stringify({
          contents,
          ...(systemInstruction && {
            systemInstruction: { parts: [{ text: systemInstruction }] }
          }),
          generationConfig: { maxOutputTokens: 600, temperature: 0.7 }
        })
      }
    );
    if (!response.ok) {
      return sendJson(res, 502, { error: 'The tutor is temporarily unavailable. Please try again shortly.' });
    }

    const data = await response.json();
    const reply = data.candidates?.[0]?.content?.parts
      ?.map(part => part.text || '')
      .join('')
      .trim();
    if (!reply) {
      return sendJson(res, 502, { error: 'The tutor could not create a reply. Please try again.' });
    }
    return sendJson(res, 200, { reply });
  } catch {
    return sendJson(res, 502, { error: 'The tutor is temporarily unavailable. Please try again shortly.' });
  }
};
