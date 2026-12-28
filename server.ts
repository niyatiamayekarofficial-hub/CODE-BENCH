import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const ALLOWED_RANGES = new Set(['4-6', '6-10', '10-14']);
const ALLOWED_DIFFICULTIES = new Set(['beginner', 'intermediate', 'experienced']);

const DIFFICULTY_GUIDANCE: Record<string, string> = {
  beginner:
    'Assume the reader knows basic programming concepts (variables, loops, functions) but is brand new to this language and framework. Define terms plainly on first mention.',
  intermediate:
    'Assume the reader has written small programs in this language before, but is unfamiliar with this specific file, patterns, or idioms.',
  experienced:
    'Assume the reader is an experienced developer coming from another language/stack. Focus on what makes this code idiomatically distinct, structural trade-offs, and subtle gotchas.',
};

const SYSTEM_INSTRUCTION = `You are acting as a patient senior engineer walking a teammate through an unfamiliar piece of code. Break the provided code document into a sequence of small, self-contained explanations called "KNOWLEDGE BYTES."

RULES FOR KNOWLEDGE BYTES:
1. Each byte covers ONE concept, function, block, or responsibility — never more.
2. Each byte must be understandable on its own, and explicitly note what earlier bytes it builds on (use "None — starting point" for Byte 1 or any independent starting byte).
3. Order the bytes so understanding builds progressively: context/purpose first, then structure, then details, then edge cases/gotchas last.
4. Use plain language first (inPlainTerms), then show the relevant code snippet (code), then explain mechanics and intent (whatsHappening), then why it exists / what breaks without it (whyItMatters).
5. Avoid restating the code line-by-line — explain WHAT it does and WHY it exists, not just a transliteration of syntax into English.
6. Keep each byte short enough to read in under 45 seconds.
7. Do not assume prior knowledge of this specific codebase — define any domain-specific terms or patterns the first time they appear.
8. Extract ONLY the relevant snippet for each byte (not the whole file).
9. After the final byte, write puttingItTogether (3–6 sentences) showing how all the bytes connect into the full picture — like reassembling puzzle pieces once each piece has been examined individually.`;

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    title: {
      type: 'string',
      description: 'Short descriptive title for this code breakdown.',
    },
    language: {
      type: 'string',
      description: 'Lowercase code fence language tag (e.g. sql, python, javascript, typescript, json).',
    },
    bytes: {
      type: 'array',
      description: 'Ordered list of self-contained knowledge bytes.',
      items: {
        type: 'object',
        properties: {
          number: {
            type: 'integer',
            description: '1-based sequential byte number.',
          },
          title: {
            type: 'string',
            description: 'Short, descriptive title for this single concept or block.',
          },
          buildsOn: {
            type: 'string',
            description: 'Earlier byte reference (e.g. "Byte 1") or "None — starting point".',
          },
          inPlainTerms: {
            type: 'string',
            description: '1–3 sentences explaining the concept/purpose in everyday language.',
          },
          code: {
            type: 'string',
            description: 'Relevant code snippet only — never the whole file.',
          },
          whatsHappening: {
            type: 'string',
            description: 'Explanation of mechanics and intent without line-by-line syntax transliteration.',
          },
          whyItMatters: {
            type: 'string',
            description: '1–2 sentences on why this piece exists and what breaks or changes without it.',
          },
        },
        required: [
          'number',
          'title',
          'buildsOn',
          'inPlainTerms',
          'code',
          'whatsHappening',
          'whyItMatters',
        ],
      },
    },
    puttingItTogether: {
      type: 'string',
      description: '3–6 sentences connecting all bytes into the complete mental model.',
    },
  },
  required: ['title', 'language', 'bytes', 'puttingItTogether'],
};

function createGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function getErrorStatus(err: unknown): number {
  if (err && typeof err === 'object') {
    const rec = err as { status?: number; code?: number };
    if (typeof rec.status === 'number') return rec.status;
    if (typeof rec.code === 'number') return rec.code;
  }
  return 0;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '200kb' }));

app.post('/api/knowledge-bytes', async (req: Request, res: Response) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const code = typeof body.code === 'string' ? body.code.trim() : '';

  if (!code) {
    res.status(400).json({ error: 'Paste a code snippet or file before generating Knowledge Bytes.' });
    return;
  }
  if (code.length > 40000) {
    res.status(400).json({ error: 'Code input is too long (maximum 40,000 characters). Try focusing on one module or section.' });
    return;
  }

  const language = cleanString(body.language, 40) || 'auto';
  const context = cleanString(body.context, 240);
  const focus = cleanString(body.focus, 200);
  const byteRange =
    typeof body.byteRange === 'string' && ALLOWED_RANGES.has(body.byteRange)
      ? body.byteRange
      : '4-6';
  const difficulty =
    typeof body.difficulty === 'string' && ALLOWED_DIFFICULTIES.has(body.difficulty)
      ? body.difficulty
      : 'beginner';

  const ai = createGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Gemini API key is not configured yet. Add GEMINI_API_KEY in Settings > Secrets to generate Knowledge Bytes.',
    });
    return;
  }

  const notes: string[] = [
    `Aim for ${byteRange} knowledge bytes total.`,
    DIFFICULTY_GUIDANCE[difficulty],
  ];
  if (language !== 'auto') {
    notes.push(`Primary language: ${language}.`);
  }
  if (context) {
    notes.push(`Context: ${context}`);
  }
  if (focus) {
    notes.push(`Focus specifically on: ${focus}`);
  }

  const userPrompt = `${notes.join('\n')}\n\nHere is the code document to break down:\n\`\`\`${language === 'auto' ? '' : language}\n${code}\n\`\`\``;

  let lastError: unknown = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: userPrompt,
        system_instruction: SYSTEM_INSTRUCTION,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: RESPONSE_SCHEMA,
        },
      });

      const rawText = interaction.output_text?.trim() ?? '';
      if (!rawText) {
        res.status(502).json({ error: 'Received an empty response from the model. Please try again.' });
        return;
      }

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        res.status(502).json({ error: 'The model returned malformed JSON. Please try again.' });
        return;
      }

      const rawBytes = Array.isArray(parsed.bytes) ? parsed.bytes : [];
      if (rawBytes.length === 0) {
        res.status(502).json({ error: 'No Knowledge Bytes were returned. Try adding more code context.' });
        return;
      }

      const normalizedBytes = rawBytes.slice(0, 16).map((item, idx) => {
        const b = (item ?? {}) as Record<string, unknown>;
        return {
          number: idx + 1,
          title: cleanString(b.title, 160) || `Part ${idx + 1}`,
          buildsOn: cleanString(b.buildsOn, 120) || (idx === 0 ? 'None — starting point' : `Byte ${idx}`),
          inPlainTerms: cleanString(b.inPlainTerms, 1200),
          code: typeof b.code === 'string' ? b.code.trim().slice(0, 6000) : '',
          whatsHappening: cleanString(b.whatsHappening, 2000),
          whyItMatters: cleanString(b.whyItMatters, 1000),
        };
      });

      res.json({
        title: cleanString(parsed.title, 160) || 'Knowledge Bytes Breakdown',
        language: cleanString(parsed.language, 40).toLowerCase() || (language === 'auto' ? 'text' : language.toLowerCase()),
        bytes: normalizedBytes,
        puttingItTogether: cleanString(parsed.puttingItTogether, 2000),
      });
      return;
    } catch (err) {
      lastError = err;
      const status = getErrorStatus(err);
      const message = err instanceof Error ? err.message : String(err);
      const isTransient = status >= 500 || message.includes('ECONNRESET') || message.includes('ETIMEDOUT');
      if (attempt === 0 && isTransient) {
        await sleep(600);
        continue;
      }
      break;
    }
  }

  const status = getErrorStatus(lastError);
  const message = lastError instanceof Error ? lastError.message : String(lastError);
  console.error('Knowledge Bytes API error:', status, message);

  if (status === 403 || message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
    res.status(403).json({
      error: 'Please check your GEMINI_API_KEY in Settings > Secrets and try again.',
    });
    return;
  }
  if (status === 429 || message.includes('RESOURCE_EXHAUSTED')) {
    res.status(429).json({
      error: 'API quota limit reached. Try again later or select a billing-enabled key in Settings > Secrets.',
    });
    return;
  }

  res.status(500).json({
    error: 'Could not generate Knowledge Bytes right now. Please try again.',
  });
});

// Unknown API routes return clean JSON 404
app.all('/api/*', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API route not found.' });
});

async function startServer() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distPath, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.wasm')) {
            res.setHeader('Content-Type', 'application/wasm');
          }
        },
      })
    );
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CODE BENCH server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
