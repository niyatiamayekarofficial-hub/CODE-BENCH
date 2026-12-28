import { LESSONS } from './lessons';
import { SQL_REFERENCE } from './reference';
import { NOSQL_LESSONS, NOSQL_REFERENCE, NOSQL_VIZ_SCENARIOS } from './nosqlData';
import { PYTHON_LESSONS, PYTHON_REFERENCE, PYTHON_VIZ_SCENARIOS } from './pythonData';
import { JS_LESSONS, JS_REFERENCE, JS_VIZ_SCENARIOS } from './javascriptData';
import { NODE_LESSONS, NODE_REFERENCE, NODE_VIZ_SCENARIOS } from './nodeData';
import type { TrackId, TrackLesson, TrackMeta, TrackReferenceItem, TrackVizScenario } from '../lib/types';

export const TRACKS: TrackMeta[] = [
  {
    id: 'sql',
    name: 'SQL',
    shortName: 'SQL',
    language: 'sql',
    tagline: 'Relational databases & analytical queries',
    summary: 'Query tables, join related data, aggregate metrics, and design schemas inside a real in-browser SQLite database.',
    runtimeLabel: 'SQLite WebAssembly',
    lessonCount: LESSONS.length,
    chapterCount: 4,
    highlights: ['SELECT, WHERE, GROUP BY & HAVING', 'INNER & LEFT JOINs across 4 tables', 'Subqueries, CASE & CREATE/INSERT'],
  },
  {
    id: 'nosql',
    name: 'NoSQL',
    shortName: 'NoSQL',
    language: 'nosql',
    tagline: 'Document databases & aggregation pipelines',
    summary: 'Work with flexible JSON documents, nested arrays, atomic updates, and MongoDB-style aggregation stages.',
    runtimeLabel: 'Document DB Engine',
    lessonCount: NOSQL_LESSONS.length,
    chapterCount: 3,
    highlights: ['Collections, documents & dot notation', '$set, $inc, $push & $pull updates', 'Aggregation pipelines & $unwind'],
  },
  {
    id: 'python',
    name: 'Python',
    shortName: 'Python',
    language: 'python',
    tagline: 'Clean scripting, data structures & OOP',
    summary: 'Learn Python from print and f-strings through comprehensions, dictionaries, functions, classes, and error handling.',
    runtimeLabel: 'In-Browser Python 3',
    lessonCount: PYTHON_LESSONS.length,
    chapterCount: 4,
    highlights: ['Variables, slicing, loops & conditionals', 'Lists, comprehensions, dicts & sets', 'Functions, lambdas, classes & try/except'],
  },
  {
    id: 'javascript',
    name: 'JavaScript',
    shortName: 'JavaScript',
    language: 'javascript',
    tagline: 'Modern ES6+, array pipelines & async/await',
    summary: 'Master core JavaScript fundamentals, functional array methods, closures, destructuring, classes, and Promises.',
    runtimeLabel: 'Browser JS Runtime',
    lessonCount: JS_LESSONS.length,
    chapterCount: 4,
    highlights: ['const/let, strict equality & arrow functions', 'map, filter, reduce & destructuring', 'Closures, classes & async/await'],
  },
  {
    id: 'nodejs',
    name: 'Node.js',
    shortName: 'Node.js',
    language: 'javascript',
    tagline: 'Backend modules, files, events & HTTP APIs',
    summary: 'Build server-side JavaScript using virtual filesystems, EventEmitter, async fs/promises, and a live simulated HTTP tester.',
    runtimeLabel: 'Virtual Node Runtime',
    lessonCount: NODE_LESSONS.length,
    chapterCount: 3,
    highlights: ['process, path & CommonJS require()', 'Live in-memory fs & fs/promises', 'EventEmitter & mini REST HTTP server'],
  },
];

export const TRACK_LESSONS: Record<Exclude<TrackId, 'sql'>, TrackLesson[]> = {
  nosql: NOSQL_LESSONS,
  python: PYTHON_LESSONS,
  javascript: JS_LESSONS,
  nodejs: NODE_LESSONS,
};

export const TRACK_VIZ: Record<Exclude<TrackId, 'sql'>, TrackVizScenario[]> = {
  nosql: NOSQL_VIZ_SCENARIOS,
  python: PYTHON_VIZ_SCENARIOS,
  javascript: JS_VIZ_SCENARIOS,
  nodejs: NODE_VIZ_SCENARIOS,
};

export const ALL_REFERENCES: TrackReferenceItem[] = [
  ...SQL_REFERENCE.map((r) => ({
    id: r.id,
    track: 'sql' as const,
    category: r.category,
    title: r.title,
    syntax: r.syntax,
    description: r.description,
    example: r.example,
  })),
  ...NOSQL_REFERENCE,
  ...PYTHON_REFERENCE,
  ...JS_REFERENCE,
  ...NODE_REFERENCE,
];

export const DEFAULT_SANDBOX_DRAFTS: Record<TrackId, string> = {
  sql: `-- Try any query against the Northwind Bookshop database.
-- Tables: authors, books, customers, orders

SELECT b.title,
       a.name AS author,
       b.genre,
       b.price
FROM books b
JOIN authors a ON b.author_id = a.id
ORDER BY b.published_year DESC;`,
  nosql: `// Try MongoDB-style queries against books, customers, and orders
db.books.find(
  { genre: "Sci-Fi" },
  { title: 1, "author.name": 1, price: 1, _id: 0 }
).sort({ price: -1 })`,
  python: `# Run Python directly in your browser
books = [
    {"title": "Kindred", "price": 15.99},
    {"title": "Americanah", "price": 18.00},
    {"title": "Invisible Cities", "price": 14.50},
]

affordable = [b["title"] for b in books if b["price"] < 17]
print("Under $17:", affordable)
print("Average:", round(sum([b["price"] for b in books]) / len(books), 2))`,
  javascript: `// Modern ES6+ JavaScript playground
const books = [
  { title: "Kindred", genre: "Sci-Fi", price: 15.99 },
  { title: "Americanah", genre: "Fiction", price: 18.0 },
  { title: "Invisible Cities", genre: "Fiction", price: 14.5 },
];

const total = books.reduce((sum, b) => sum + b.price, 0);
console.log("Titles:", books.map((b) => b.title).join(", "));
console.log("Catalog total: $" + total.toFixed(2));`,
  nodejs: `// Node.js virtual runtime (fs, fs/promises, path, events, http)
const http = require("http");
const fs = require("fs");

const server = http.createServer((req, res) => {
  if (req.method === "GET" && req.url === "/api/books") {
    res.writeHead(200, { "content-type": "application/json" });
    return res.end(fs.readFileSync("/app/data/books.json", "utf8"));
  }
  if (req.method === "GET" && req.url === "/health") {
    res.writeHead(200, { "content-type": "application/json" });
    return res.end(JSON.stringify({ ok: true, node: process.version }));
  }
  res.writeHead(404, { "content-type": "application/json" });
  res.end(JSON.stringify({ error: "Not found" }));
});

server.listen(3000);
console.log("Try sending GET /api/books or GET /health in the HTTP Tester below!");`,
};

export function getTrackLessonIds(track: TrackId): string[] {
  if (track === 'sql') return LESSONS.map((l) => l.id);
  return TRACK_LESSONS[track].map((l) => l.id);
}

export function getTrackMeta(track: TrackId): TrackMeta {
  return TRACKS.find((t) => t.id === track) || TRACKS[0];
}
