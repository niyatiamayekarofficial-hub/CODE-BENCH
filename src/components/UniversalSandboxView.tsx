import { useEffect, useRef, useState } from 'react';
import { FileText, Play, RotateCcw, Send } from 'lucide-react';
import { getTrackMeta } from '../data/tracks';
import type { RunOutput, TrackId } from '../lib/types';
import { runPython } from '../lib/pythonEngine';
import {
  INITIAL_VIRTUAL_FILES,
  runJavaScript,
  runNodeJs,
  type NodeServerHandle,
  type SimulatedHttpResponse,
} from '../lib/jsNodeEngine';
import { createBookshopCollections, runNoSql, type NoSqlCollections } from '../lib/nosqlEngine';
import { CodeEditor, type CodeEditorHandle } from './CodeEditor';
import { ConsoleOutput } from './ConsoleOutput';

interface UniversalSandboxViewProps {
  track: Exclude<TrackId, 'sql'>;
  draftCode: string;
  onDraftChange: (code: string) => void;
}

const SNIPPETS: Record<Exclude<TrackId, 'sql'>, { label: string; code: string }[]> = {
  nosql: [
    {
      label: 'Filter & sort',
      code: 'db.books.find({ genre: "Sci-Fi" }, { title: 1, price: 1, _id: 0 }).sort({ price: -1 })',
    },
    {
      label: 'Nested author',
      code: 'db.books.find({ "author.country": "USA" }, { title: 1, "author.name": 1, _id: 0 })',
    },
    {
      label: 'Revenue pipeline',
      code: `db.orders.aggregate([\n  { $match: { status: "completed" } },\n  { $group: { _id: "$city", total: { $sum: "$total" }, orders: { $sum: 1 } } },\n  { $sort: { total: -1 } }\n])`,
    },
    {
      label: 'Unwind items',
      code: `db.orders.aggregate([\n  { $match: { status: "completed" } },\n  { $unwind: "$items" },\n  { $group: { _id: "$items.genre", copies: { $sum: "$items.qty" } } },\n  { $sort: { copies: -1 } }\n])`,
    },
  ],
  python: [
    {
      label: 'Comprehensions',
      code: 'nums = list(range(1, 11))\nprint("Squares of evens:", [n * n for n in nums if n % 2 == 0])',
    },
    {
      label: 'Word count',
      code: 'text = "sql python node sql python sql"\ncounts = {}\nfor word in text.split():\n    counts[word] = counts.get(word, 0) + 1\nprint(counts)',
    },
    {
      label: 'Classes',
      code: 'class Book:\n    def __init__(self, title, pages):\n        self.title = title\n        self.pages = pages\n    def is_long(self):\n        return self.pages >= 350\n\nb = Book("Americanah", 588)\nprint(b.title, "long?", b.is_long())',
    },
  ],
  javascript: [
    {
      label: 'Array pipeline',
      code: `const nums = [3, 12, 7, 18, 5, 22];\nconst res = nums.filter((n) => n >= 10).map((n) => n * 2);\nconsole.log(res);`,
    },
    {
      label: 'Closures',
      code: `function createId(prefix) {\n  let i = 0;\n  return () => \`\${prefix}-\${++i}\`;\n}\nconst nextBook = createId("BK");\nconsole.log(nextBook(), nextBook(), nextBook());`,
    },
    {
      label: 'Promise.all',
      code: `const task = (name, val) => Promise.resolve({ name, val });\nconst results = await Promise.all([task("SQL", 12), task("Python", 10)]);\nconsole.log(results);`,
    },
  ],
  nodejs: [
    {
      label: 'HTTP API server',
      code: `const http = require("http");\nconst fs = require("fs");\n\nconst server = http.createServer((req, res) => {\n  if (req.method === "GET" && req.url === "/api/books") {\n    res.writeHead(200, { "content-type": "application/json" });\n    return res.end(fs.readFileSync("/app/data/books.json", "utf8"));\n  }\n  if (req.method === "GET" && req.url === "/health") {\n    res.writeHead(200, { "content-type": "application/json" });\n    return res.end(JSON.stringify({ ok: true, node: process.version }));\n  }\n  res.writeHead(404, { "content-type": "application/json" });\n  res.end(JSON.stringify({ error: "Not found" }));\n});\n\nserver.listen(3000);`,
    },
    {
      label: 'Read & write files',
      code: `const fs = require("fs");\nfs.writeFileSync("/app/greeting.txt", "Hello from Node.js!");\nconsole.log("Files:", fs.readdirSync("/app"));\nconsole.log("Content:", fs.readFileSync("/app/greeting.txt", "utf8"));`,
    },
    {
      label: 'EventEmitter',
      code: `const { EventEmitter } = require("events");\nconst bus = new EventEmitter();\nbus.on("order", (book) => console.log("Order received:", book));\nbus.emit("order", "Kindred");\nbus.emit("order", "Dune");`,
    },
  ],
};

export function UniversalSandboxView({
  track,
  draftCode,
  onDraftChange,
}: UniversalSandboxViewProps) {
  const meta = getTrackMeta(track);
  const editorRef = useRef<CodeEditorHandle>(null);

  const [output, setOutput] = useState<RunOutput | null>(null);
  const [collections, setCollections] = useState<NoSqlCollections>(() => createBookshopCollections());
  const [virtualFiles, setVirtualFiles] = useState<Record<string, string>>(() => ({
    ...INITIAL_VIRTUAL_FILES,
  }));
  const [selectedFile, setSelectedFile] = useState<string>('/app/data/books.json');
  const [serverHandle, setServerHandle] = useState<NodeServerHandle | null>(null);
  const [reqMethod, setReqMethod] = useState<'GET' | 'POST'>('GET');
  const [reqPath, setReqPath] = useState('/api/books');
  const [httpRes, setHttpRes] = useState<SimulatedHttpResponse | null>(null);

  useEffect(() => {
    setOutput(null);
    setHttpRes(null);
    setServerHandle(null);
  }, [track]);

  const handleRun = async (override?: string) => {
    const src = override ?? draftCode;
    if (track === 'python') {
      setOutput(runPython(src));
    } else if (track === 'javascript') {
      setOutput(await runJavaScript(src));
    } else if (track === 'nosql') {
      const res = runNoSql(src, collections);
      setCollections({ ...res.collections });
      setOutput(res);
    } else if (track === 'nodejs') {
      const res = await runNodeJs(src, virtualFiles);
      if (res.virtualFiles) setVirtualFiles(res.virtualFiles);
      setServerHandle(res.server ?? null);
      setHttpRes(null);
      setOutput(res);
    }
  };

  const handleResetState = () => {
    if (track === 'nosql') {
      setCollections(createBookshopCollections());
      setOutput({ ok: true, stdout: ['Collections restored to original bookshop documents.'], durationMs: 0.1 });
    } else if (track === 'nodejs') {
      setVirtualFiles({ ...INITIAL_VIRTUAL_FILES });
      setServerHandle(null);
      setHttpRes(null);
      setOutput({ ok: true, stdout: ['Virtual workspace /app restored to original files.'], durationMs: 0.1 });
    }
  };

  const handleSendHttp = () => {
    if (!serverHandle) return;
    setHttpRes(serverHandle.dispatch(reqMethod, reqPath));
  };

  const hasSidebar = track === 'nosql' || track === 'nodejs';

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col lg:flex-row">
      {hasSidebar && (
        <aside className="w-full shrink-0 border-b-2 border-border-heavy bg-card p-5 lg:w-[300px] lg:border-b-0 lg:border-r-2">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-bold uppercase tracking-[0.04em] text-ink">
              {track === 'nosql' ? 'Collections' : 'Workspace Files'}
            </h2>
            <button
              type="button"
              onClick={handleResetState}
              className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold uppercase text-ink-dim hover:text-accent whitespace-nowrap"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          </div>

          {track === 'nosql' && (
            <div className="space-y-2.5">
              {Object.entries(collections).map(([name, docs]) => (
                <div key={name} className="border-2 border-border-heavy bg-bg p-3 shadow-print-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[13px] font-bold text-ink">{name}</span>
                    <button
                      type="button"
                      onClick={() => {
                        const q = `db.${name}.find()`;
                        onDraftChange(q);
                        void handleRun(q);
                      }}
                      className="font-mono text-[11px] font-bold uppercase text-accent hover:underline"
                    >
                      View ({docs.length})
                    </button>
                  </div>
                  {docs[0] && (
                    <p className="mt-1.5 font-mono text-[11px] leading-relaxed text-ink-dim break-words">
                      {Object.keys(docs[0]).join(', ')}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          {track === 'nodejs' && (
            <div className="space-y-2">
              {Object.keys(virtualFiles).sort().map((fp) => (
                <button
                  key={fp}
                  type="button"
                  onClick={() => setSelectedFile(fp)}
                  className={`flex w-full items-center gap-2 border px-3 py-2 text-left font-mono text-xs transition-colors ${
                    selectedFile === fp
                      ? 'border-border-heavy bg-panel font-bold text-ink'
                      : 'border-border-soft bg-bg text-ink-dim hover:border-border-heavy'
                  }`}
                >
                  <FileText className="h-3.5 w-3.5 shrink-0 text-accent" />
                  <span className="truncate">{fp}</span>
                </button>
              ))}

              {selectedFile in virtualFiles && (
                <div className="mt-4 overflow-hidden border-2 border-border-heavy bg-bg">
                  <div className="border-b border-border-soft bg-sage px-3 py-1.5 font-mono text-[11px] font-bold text-ink">
                    {selectedFile}
                  </div>
                  <pre className="max-h-52 overflow-auto p-3 font-mono text-[11.5px] leading-relaxed text-ink">
                    {virtualFiles[selectedFile]}
                  </pre>
                </div>
              )}
            </div>
          )}
        </aside>
      )}

      <section className="flex-1 bg-bg px-5 py-6 sm:px-8 sm:py-7">
        <div className="mx-auto max-w-[1040px]">
          <h1 className="font-display text-[26px] font-bold tracking-tight text-ink">
            {meta.name} Sandbox
          </h1>
          <p className="mt-1 text-sm text-ink-dim">{meta.summary}</p>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] font-bold uppercase text-ink-dim">
              Examples:
            </span>
            {SNIPPETS[track].map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => {
                  onDraftChange(s.code);
                  editorRef.current?.focus();
                }}
                className="border border-border-heavy bg-card px-2.5 py-1 font-mono text-[11px] font-semibold text-ink hover:bg-panel whitespace-nowrap shrink-0"
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="mt-3">
            <CodeEditor
              ref={editorRef}
              value={draftCode}
              onChange={onDraftChange}
              onRun={() => void handleRun()}
              language={meta.language}
              minHeight={230}
              ariaLabel={`${meta.name} sandbox editor`}
            />
          </div>

          <div className="mt-3.5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void handleRun()}
              className="inline-flex items-center gap-2 border border-border-heavy bg-accent px-4 py-2 font-mono text-xs font-bold uppercase tracking-[0.06em] text-accent-ink shadow-print-sm hover:bg-accent-hover transition-colors whitespace-nowrap shrink-0"
            >
              <Play className="h-3.5 w-3.5" />
              Run Code
            </button>
            <span className="font-mono text-[11px] text-ink-dim">Shortcut: Ctrl / Cmd + Enter</span>
          </div>

          {track === 'nodejs' && serverHandle && (
            <div className="mt-6 border-2 border-border-heavy bg-card p-4 shadow-print-sm">
              <p className="font-mono text-xs font-bold uppercase text-ink">
                Simulated HTTP Client
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <select
                  value={reqMethod}
                  onChange={(e) => setReqMethod(e.target.value as 'GET' | 'POST')}
                  aria-label="HTTP method"
                  className="border border-border-heavy bg-bg px-2.5 py-1.5 font-mono text-xs font-bold text-ink focus:outline-none focus:ring-2 focus:ring-accent"
                >
                  <option value="GET">GET</option>
                  <option value="POST">POST</option>
                </select>
                <input
                  type="text"
                  value={reqPath}
                  onChange={(e) => setReqPath(e.target.value)}
                  aria-label="HTTP request path"
                  className="min-w-[180px] flex-1 border border-border-heavy bg-bg px-3 py-1.5 font-mono text-xs text-ink focus:outline-none focus:ring-2 focus:ring-accent"
                />
                <button
                  type="button"
                  onClick={handleSendHttp}
                  className="inline-flex items-center gap-1.5 border border-border-heavy bg-ink px-3.5 py-1.5 font-mono text-xs font-bold uppercase text-bg hover:bg-ink-hover whitespace-nowrap shrink-0"
                >
                  <Send className="h-3 w-3" />
                  Send Request
                </button>
              </div>
              {httpRes && (
                <div className="mt-3 border border-border-heavy bg-panel p-3">
                  <p className="font-mono text-xs font-bold text-ink">
                    HTTP {httpRes.status} · {httpRes.headers['content-type'] || 'text/plain'}
                  </p>
                  <pre className="mt-1.5 max-h-48 overflow-auto font-mono text-xs text-ink">
                    {httpRes.body}
                  </pre>
                </div>
              )}
            </div>
          )}

          <div className="mt-6">
            <h2 className="mb-2 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-ink-dim">
              Output
            </h2>
            <ConsoleOutput
              output={output}
              emptyPrompt={`Click Run Code to execute your ${meta.shortName} script inside the browser.`}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
