export type ByteRange = '4-6' | '6-10' | '10-14';
export type DifficultyLevel = 'beginner' | 'intermediate' | 'experienced';

export interface KnowledgeByte {
  number: number;
  title: string;
  buildsOn: string;
  inPlainTerms: string;
  code: string;
  whatsHappening: string;
  whyItMatters: string;
}

export interface KnowledgeBytesDeck {
  title: string;
  language: string;
  bytes: KnowledgeByte[];
  puttingItTogether: string;
}

export interface BytesOptions {
  language: string;
  context: string;
  byteRange: ByteRange;
  difficulty: DifficultyLevel;
  focus: string;
}

export const LANGUAGE_OPTIONS: { value: string; label: string }[] = [
  { value: 'auto', label: 'Auto-detect' },
  { value: 'sql', label: 'SQL' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'python', label: 'Python' },
  { value: 'json', label: 'NoSQL / JSON' },
  { value: 'bash', label: 'Shell / Bash' },
  { value: 'html', label: 'HTML / CSS' },
  { value: 'go', label: 'Go' },
  { value: 'rust', label: 'Rust' },
  { value: 'java', label: 'Java' },
];

export const DIFFICULTY_OPTIONS: { value: DifficultyLevel; label: string; hint: string }[] = [
  {
    value: 'beginner',
    label: 'Beginner',
    hint: 'Knows basic programming, new to this language/framework.',
  },
  {
    value: 'intermediate',
    label: 'Intermediate',
    hint: 'Comfortable in the language, new to this specific file.',
  },
  {
    value: 'experienced',
    label: 'Experienced (other stack)',
    hint: 'Focus on idioms, architecture, and subtle gotchas.',
  },
];

export interface SampleCode {
  id: string;
  label: string;
  language: string;
  context: string;
  code: string;
}

export const SAMPLE_CODES: SampleCode[] = [
  {
    id: 'sql-cohort',
    label: 'SQL Query',
    language: 'sql',
    context: 'Analytics query calculating monthly genre revenue and rank.',
    code: `WITH completed_sales AS (
  SELECT
    b.genre,
    strftime('%Y-%m', o.order_date) AS sale_month,
    b.price * o.quantity AS line_total
  FROM orders o
  JOIN books b ON o.book_id = b.id
  WHERE o.status = 'completed'
),
monthly_totals AS (
  SELECT
    genre,
    sale_month,
    ROUND(SUM(line_total), 2) AS revenue
  FROM completed_sales
  GROUP BY genre, sale_month
)
SELECT
  genre,
  sale_month,
  revenue,
  RANK() OVER (PARTITION BY sale_month ORDER BY revenue DESC) AS rank_in_month
FROM monthly_totals
WHERE revenue >= 40
ORDER BY sale_month DESC, rank_in_month ASC;`,
  },
  {
    id: 'node-api',
    label: 'Node.js Route',
    language: 'javascript',
    context: 'Minimal HTTP server route with JSON parsing and error handling.',
    code: `const http = require('http');

function sendJson(res, status, payload) {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req, maxBytes = 64 * 1024) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > maxBytes) {
        req.destroy();
        reject(new Error('Body too large'));
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'POST' && req.url === '/orders') {
    try {
      const body = await readJsonBody(req);
      if (!body.bookId || body.qty < 1) {
        return sendJson(res, 400, { error: 'Valid bookId and qty required' });
      }
      return sendJson(res, 201, { ok: true, order: body });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }
  return sendJson(res, 404, { error: 'Not found' });
});

server.listen(3000);`,
  },
  {
    id: 'py-retry',
    label: 'Python Decorator',
    language: 'python',
    context: 'Reusable retry decorator with exponential backoff.',
    code: `import time
from functools import wraps

def retry(max_attempts=3, base_delay=0.5):
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            last_error = None
            for attempt in range(1, max_attempts + 1):
                try:
                    return func(*args, **kwargs)
                except (ConnectionError, TimeoutError) as err:
                    last_error = err
                    if attempt == max_attempts:
                        break
                    wait = base_delay * (2 ** (attempt - 1))
                    time.sleep(wait)
            raise last_error
        return wrapper
    return decorator

@retry(max_attempts=3, base_delay=0.2)
def fetch_inventory(sku):
    # Imagine a flaky HTTP request here
    return {"sku": sku, "in_stock": True}`,
  },
  {
    id: 'js-debounce',
    label: 'React Hook',
    language: 'typescript',
    context: 'Custom React hook that debounces a changing value.',
    code: `import { useEffect, useState } from 'react';

export function useDebouncedValue<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebounced(value);
    }, delayMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [value, delayMs]);

  return debounced;
}`,
  },
  {
    id: 'nosql-pipeline',
    label: 'NoSQL Pipeline',
    language: 'json',
    context: 'MongoDB-style aggregation pipeline summarizing completed orders.',
    code: `db.orders.aggregate([
  { "$match": { "status": "completed" } },
  { "$unwind": "$items" },
  {
    "$group": {
      "_id": "$items.genre",
      "copiesSold": { "$sum": "$items.qty" },
      "revenue": { "$sum": { "$multiply": ["$items.price", "$items.qty"] } }
    }
  },
  { "$match": { "revenue": { "$gte": 40 } } },
  { "$sort": { "revenue": -1 } },
  { "$limit": 5 }
])`,
  },
];

/** Exact model-agnostic Markdown output format from the Knowledge Bytes specification. */
export function formatKnowledgeBytesMarkdown(deck: KnowledgeBytesDeck): string {
  const lang = deck.language || 'text';
  const sections = deck.bytes.map((b) => {
    return [
      '---',
      `### Byte ${b.number}: ${b.title}`,
      `**Builds on:** ${b.buildsOn}`,
      '',
      '**In plain terms:**',
      b.inPlainTerms,
      '',
      '**The code:**',
      `\`\`\`${lang}`,
      b.code,
      '```',
      '',
      "**What's happening:**",
      b.whatsHappening,
      '',
      '**Why it matters:**',
      b.whyItMatters,
    ].join('\n');
  });

  return [
    `# ${deck.title}`,
    '',
    ...sections,
    '',
    '---',
    '## PUTTING IT TOGETHER',
    '',
    deck.puttingItTogether,
  ].join('\n\n');
}

/** Pre-filled model-agnostic prompt matching the PDF so users can paste into any LLM. */
export function buildModelAgnosticPrompt(code: string, opts: BytesOptions): string {
  const difficultyText =
    opts.difficulty === 'beginner'
      ? 'Assume the reader knows basic programming but is new to this specific language/framework.'
      : opts.difficulty === 'intermediate'
      ? 'Assume the reader knows the language basics but is unfamiliar with this specific file.'
      : 'Assume the reader is experienced in another language and wants idiomatic insights and gotchas.';

  const extras: string[] = [`Aim for ${opts.byteRange} bytes total.`, difficultyText];
  if (opts.context.trim()) {
    extras.push(`Context: ${opts.context.trim()}`);
  }
  if (opts.focus.trim()) {
    extras.push(`Only focus on: ${opts.focus.trim()}`);
  }

  const fenceLang = opts.language === 'auto' ? '' : opts.language;

  return `You are acting as a patient senior engineer walking a teammate through an unfamiliar piece of code. Your job is to break the following code document into a series of small, self-contained explanations called "KNOWLEDGE BYTES."

RULES FOR KNOWLEDGE BYTES:
1. Each byte covers ONE concept, function, block, or responsibility — never more.
2. Each byte must be understandable on its own, but should note what earlier bytes it builds on (if any).
3. Order the bytes so understanding builds progressively: context/purpose first, then structure, then details, then edge cases/gotchas last.
4. Use plain language first, then show the relevant code snippet, then explain it.
5. Avoid restating the code line-by-line — explain WHAT it does and WHY it exists, not just a transliteration of syntax into English.
6. Keep each byte short enough to read in under 45 seconds.
7. Do not assume prior knowledge of this specific codebase — define any domain-specific terms or patterns the first time they appear.

OUTPUT FORMAT (repeat for each byte):

---
### Byte [N]: [Short, descriptive title]
**Builds on:** [Byte # or "None — starting point"]

**In plain terms:**
[1-3 sentences explaining the concept/purpose in everyday language]

**The code:**
\`\`\`[language]
[relevant snippet only — not the whole file]
\`\`\`

**What's happening:**
[Explanation of the snippet — mechanics + intent]

**Why it matters:**
[1-2 sentences on why this piece exists / what breaks or changes if it didn't]

After the final byte, add a short "PUTTING IT TOGETHER" section (3-6 sentences) that shows how all the bytes connect into the full picture — like reassembling puzzle pieces once each piece has been examined individually.

${extras.join('\n')}

Here is the code document to break down:

\`\`\`${fenceLang}
${code.trim() || '[PASTE CODE DOCUMENT HERE]'}
\`\`\``;
}
