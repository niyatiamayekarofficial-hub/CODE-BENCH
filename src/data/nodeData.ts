import type { TrackLesson, TrackReferenceItem, TrackVizScenario } from '../lib/types';

export const NODE_LESSONS: TrackLesson[] = [
  {
    id: 'node-runtime',
    track: 'nodejs',
    number: '01',
    chapter: 'Runtime & Modules',
    chapterOrder: 1,
    title: 'The Node.js Runtime',
    duration: '3 min',
    summary: 'Explore how Node runs JavaScript outside the browser using process metadata and environment variables.',
    concepts: [
      {
        heading: 'No browser DOM — system APIs instead',
        body: 'In Node.js there is no window or document. Instead you get globals like process (version, cwd, env, argv) and built-in modules for files, networking, and paths.',
      },
    ],
    examples: [
      {
        label: 'Inspect process',
        code: 'console.log("Node:", process.version);\nconsole.log("Folder:", process.cwd());\nconsole.log("Env:", process.env.NODE_ENV);',
        note: 'process.env holds runtime configuration like PORT or database URLs.',
      },
    ],
    challenge: 'Log process.env.PORT to the console.',
    starterCode: 'console.log();',
    hints: [
      'Pass process.env.PORT inside console.log(...).',
    ],
    keyTakeaway: 'Node replaces browser APIs with OS-level tools like process, fs, path, and http.',
    check: {
      solutionCode: 'console.log(process.env.PORT);',
      evaluate: (run) =>
        run.ok && run.stdout.join('\n').trim() === '3000'
          ? { passed: true, message: 'Passed — logged PORT 3000 from process.env.' }
          : { passed: false, message: 'Expected output: 3000.' },
    },
  },
  {
    id: 'node-path',
    track: 'nodejs',
    number: '02',
    chapter: 'Runtime & Modules',
    chapterOrder: 1,
    title: 'Modules & path',
    duration: '3 min',
    summary: 'Import Node built-in modules with require() and build safe cross-platform file paths.',
    concepts: [
      {
        heading: 'Never glue paths with string +',
        body: 'Use path.join() to avoid double slashes or Windows vs Linux separator bugs. path.extname() and path.basename() parse filenames reliably.',
      },
    ],
    examples: [
      {
        label: 'Join and inspect a path',
        code: 'const path = require("path");\nconst file = path.join("/app", "data", "books.json");\nconsole.log(file);\nconsole.log("ext:", path.extname(file));',
        note: 'require("path") loads Node\'s built-in path module.',
      },
    ],
    challenge: 'Use path.basename("/app/data/books.json") and log the filename.',
    starterCode: 'const path = require("path");\n',
    hints: [
      'console.log(path.basename("/app/data/books.json"));',
    ],
    keyTakeaway: 'Always use the path module instead of hand-concatenating file paths.',
    check: {
      solutionCode: 'const path = require("path");\nconsole.log(path.basename("/app/data/books.json"));',
      evaluate: (run) =>
        run.ok && run.stdout.join('\n').trim() === 'books.json'
          ? { passed: true, message: 'Passed — extracted "books.json".' }
          : { passed: false, message: 'Expected output: books.json.' },
    },
  },
  {
    id: 'node-fs-sync',
    track: 'nodejs',
    number: '03',
    chapter: 'Files & Events',
    chapterOrder: 2,
    title: 'Reading & Writing Files',
    duration: '4 min',
    summary: 'Read JSON files, parse them into JavaScript objects, and write new files into the virtual workspace.',
    concepts: [
      {
        heading: 'Virtual workspace files',
        body: 'This standalone workbook includes a real in-memory filesystem at /app containing package.json, notes.txt, and data/books.json. Writes take effect immediately!',
      },
    ],
    examples: [
      {
        label: 'Read and parse books.json',
        code: 'const fs = require("fs");\nconst raw = fs.readFileSync("/app/data/books.json", "utf8");\nconst books = JSON.parse(raw);\nconsole.log(books.map((b) => b.title));',
        note: 'Files store text, so JSON.parse converts the string back into JS arrays/objects.',
      },
    ],
    challenge: 'Read /app/data/books.json with fs.readFileSync, parse it, and log how many books it contains (books.length).',
    starterCode: 'const fs = require("fs");\nconst raw = fs.readFileSync("/app/data/books.json", "utf8");\n',
    hints: [
      'const books = JSON.parse(raw);',
      'console.log(books.length);',
    ],
    keyTakeaway: 'Use JSON.parse when reading JSON files and JSON.stringify(data, null, 2) when writing them.',
    check: {
      solutionCode: 'const fs = require("fs");\nconst raw = fs.readFileSync("/app/data/books.json", "utf8");\nconst books = JSON.parse(raw);\nconsole.log(books.length);',
      evaluate: (run) =>
        run.ok && run.stdout.join('\n').trim() === '3'
          ? { passed: true, message: 'Passed — parsed books.json and logged 3.' }
          : { passed: false, message: 'Expected output: 3.' },
    },
  },
  {
    id: 'node-fs-write',
    track: 'nodejs',
    number: '04',
    chapter: 'Files & Events',
    chapterOrder: 2,
    title: 'Writing New Files',
    duration: '3 min',
    summary: 'Persist data to disk using fs.writeFileSync and verify directory contents with readdirSync.',
    concepts: [
      {
        heading: 'Creating files programmatically',
        body: 'writeFileSync creates the file if it does not exist or replaces it if it does. Open the Node Sandbox tab anytime to inspect your updated virtual files panel.',
      },
    ],
    examples: [
      {
        label: 'Write and list',
        code: 'const fs = require("fs");\nfs.writeFileSync("/app/hello.txt", "Saved from Node!");\nconsole.log(fs.readdirSync("/app"));',
        note: 'readdirSync lists filenames inside a directory.',
      },
    ],
    challenge: 'Write "Ready" to /app/status.txt using fs.writeFileSync, then read it back and log its contents.',
    starterCode: 'const fs = require("fs");\n',
    hints: [
      'fs.writeFileSync("/app/status.txt", "Ready");',
      'console.log(fs.readFileSync("/app/status.txt", "utf8"));',
    ],
    keyTakeaway: 'fs.writeFileSync + readFileSync let CLI scripts and setup tools persist files directly.',
    check: {
      solutionCode: 'const fs = require("fs");\nfs.writeFileSync("/app/status.txt", "Ready");\nconsole.log(fs.readFileSync("/app/status.txt", "utf8"));',
      evaluate: (run) => {
        const saved = run.virtualFiles?.['/app/status.txt'];
        if (run.ok && saved === 'Ready' && run.stdout.join('\n').trim() === 'Ready') {
          return { passed: true, message: 'Passed — created /app/status.txt and logged "Ready".' };
        }
        return { passed: false, message: 'Make sure /app/status.txt contains "Ready" and you log its value.' };
      },
    },
  },
  {
    id: 'node-fs-promises',
    track: 'nodejs',
    number: '05',
    chapter: 'Files & Events',
    chapterOrder: 2,
    title: 'Async File I/O with Promises',
    duration: '4 min',
    summary: 'Avoid blocking Node\'s single event loop by preferring fs/promises with async / await.',
    concepts: [
      {
        heading: 'Why sync I/O hurts servers',
        body: 'Synchronous calls freeze the entire Node process while waiting for disk reads. Production servers use fs/promises so other incoming requests keep flowing.',
      },
    ],
    examples: [
      {
        label: 'Read package.json asynchronously',
        code: 'const fs = require("fs/promises");\nconst raw = await fs.readFile("/app/package.json", "utf8");\nconst pkg = JSON.parse(raw);\nconsole.log(pkg.name);',
        note: 'await yields control back to the event loop until the file arrives.',
      },
    ],
    challenge: 'Using require("fs/promises") and await, read /app/package.json, parse it, and log pkg.version.',
    starterCode: 'const fs = require("fs/promises");\nconst raw = await fs.readFile("/app/package.json", "utf8");\n',
    hints: [
      'const pkg = JSON.parse(raw);',
      'console.log(pkg.version);',
    ],
    keyTakeaway: 'Use fs/promises with async/await in servers so I/O stays non-blocking.',
    check: {
      solutionCode: 'const fs = require("fs/promises");\nconst raw = await fs.readFile("/app/package.json", "utf8");\nconst pkg = JSON.parse(raw);\nconsole.log(pkg.version);',
      evaluate: (run) =>
        run.ok && run.stdout.join('\n').trim() === '1.0.0'
          ? { passed: true, message: 'Passed — read package.json asynchronously and logged 1.0.0.' }
          : { passed: false, message: 'Expected output: 1.0.0.' },
    },
  },
  {
    id: 'node-events',
    track: 'nodejs',
    number: '06',
    chapter: 'Files & Events',
    chapterOrder: 2,
    title: 'Events & EventEmitter',
    duration: '4 min',
    summary: 'React to named events using Node\'s core publish/subscribe EventEmitter pattern.',
    concepts: [
      {
        heading: 'Everything in Node is event-driven',
        body: 'HTTP servers, streams, and sockets all extend EventEmitter. Register listeners with .on(event, fn) and fire events with .emit(event, payload). Use .once() for one-time listeners.',
      },
    ],
    examples: [
      {
        label: 'Order notification emitter',
        code: 'const { EventEmitter } = require("events");\nconst bus = new EventEmitter();\nbus.on("order", (item) => console.log("Shipped:", item));\nbus.emit("order", "Kindred");\nbus.emit("order", "Dune");',
        note: 'Multiple listeners can subscribe to the same event independently.',
      },
    ],
    challenge: 'Register a listener on "login" that logs `Welcome ${user}`, then emit "login" with "Maya".',
    starterCode: 'const { EventEmitter } = require("events");\nconst emitter = new EventEmitter();\n',
    hints: [
      'emitter.on("login", (user) => console.log(`Welcome ${user}`));',
      'emitter.emit("login", "Maya");',
    ],
    keyTakeaway: 'EventEmitter decouples code that produces events from code that reacts to them.',
    check: {
      solutionCode: 'const { EventEmitter } = require("events");\nconst emitter = new EventEmitter();\nemitter.on("login", (user) => console.log(`Welcome ${user}`));\nemitter.emit("login", "Maya");',
      evaluate: (run) =>
        run.ok && run.stdout.join('\n').trim() === 'Welcome Maya'
          ? { passed: true, message: 'Passed — emitted "login" and logged "Welcome Maya".' }
          : { passed: false, message: 'Expected output: Welcome Maya.' },
    },
  },
  {
    id: 'node-http',
    track: 'nodejs',
    number: '07',
    chapter: 'Servers & APIs',
    chapterOrder: 3,
    title: 'HTTP Servers',
    duration: '5 min',
    summary: 'Create a real request/response server handler with http.createServer().',
    concepts: [
      {
        heading: 'req comes in, res goes out',
        body: 'Every HTTP request invokes your callback with req (method, url, headers) and res (writeHead, setHeader, end). Always end every response so the client is not left hanging.',
      },
    ],
    examples: [
      {
        label: 'Basic JSON server',
        code: 'const http = require("http");\nconst server = http.createServer((req, res) => {\n  res.writeHead(200, { "content-type": "application/json" });\n  res.end(JSON.stringify({ ok: true, path: req.url }));\n});\nserver.listen(3000);\nconsole.log(server.dispatch("GET", "/health"));',
        note: 'In our Node Sandbox you can even fire interactive GET/POST requests at your server!',
      },
    ],
    challenge: 'Create a server that responds with status 200 and body "Hello Node", then call server.listen(3000).',
    starterCode: 'const http = require("http");\nconst server = http.createServer((req, res) => {\n  res.writeHead(200, { "content-type": "text/plain" });\n  \n});\nserver.listen(3000);',
    hints: [
      'Call res.end("Hello Node"); inside createServer.',
      'Then log server.dispatch("GET", "/").body to inspect the response.',
    ],
    keyTakeaway: 'HTTP servers simply map incoming (method, url) requests to status codes, headers, and response bodies.',
    check: {
      solutionCode: 'const http = require("http");\nconst server = http.createServer((req, res) => {\n  res.writeHead(200, { "content-type": "text/plain" });\n  res.end("Hello Node");\n});\nserver.listen(3000);\nconsole.log(server.dispatch("GET", "/").body);',
      evaluate: (run) =>
        run.ok && run.httpRoutesAvailable
          ? { passed: true, message: 'Passed — HTTP server created and listening on port 3000.' }
          : { passed: false, message: 'Create the server using http.createServer((req, res) => ...) and call res.end("Hello Node").' },
    },
  },
  {
    id: 'node-rest-api',
    track: 'nodejs',
    number: '08',
    chapter: 'Servers & APIs',
    chapterOrder: 3,
    title: 'Routing a Mini REST API',
    duration: '5 min',
    summary: 'Combine req.method, req.url, fs, and JSON status codes (200 vs 404) into a real API.',
    concepts: [
      {
        heading: 'Route by method and URL',
        body: 'Check req.method === "GET" && req.url === "/api/books" to serve JSON data, and fall back to status 404 when no route matches.',
      },
    ],
    examples: [
      {
        label: 'Serve books.json via HTTP',
        code: 'const http = require("http");\nconst fs = require("fs");\nconst server = http.createServer((req, res) => {\n  if (req.method === "GET" && req.url === "/api/books") {\n    res.writeHead(200, { "content-type": "application/json" });\n    return res.end(fs.readFileSync("/app/data/books.json", "utf8"));\n  }\n  res.writeHead(404, { "content-type": "application/json" });\n  res.end(JSON.stringify({ error: "Not found" }));\n});\nserver.listen(3000);\nconsole.log(server.dispatch("GET", "/api/books").status);\nconsole.log(server.dispatch("GET", "/missing").status);',
        note: 'Always return early after res.end() so you do not send headers twice.',
      },
    ],
    challenge: 'Test both GET /api/books (status 200) and GET /unknown (status 404) by running the mini API server.',
    starterCode: 'const http = require("http");\nconst fs = require("fs");\nconst server = http.createServer((req, res) => {\n  if (req.method === "GET" && req.url === "/api/books") {\n    res.writeHead(200, { "content-type": "application/json" });\n    return res.end(fs.readFileSync("/app/data/books.json", "utf8"));\n  }\n  res.writeHead(404);\n  res.end("Not found");\n});\nserver.listen(3000);\nconsole.log(server.dispatch("GET", "/api/books").status);\nconsole.log(server.dispatch("GET", "/unknown").status);',
    hints: [
      'Run the server and verify both 200 and 404 statuses print to the console.',
    ],
    keyTakeaway: 'Combining http, fs, and JSON routing forms the foundation of Express, Fastify, and every Node API.',
    check: {
      solutionCode: 'const http = require("http");\nconst fs = require("fs");\nconst server = http.createServer((req, res) => {\n  if (req.method === "GET" && req.url === "/api/books") {\n    res.writeHead(200, { "content-type": "application/json" });\n    return res.end(fs.readFileSync("/app/data/books.json", "utf8"));\n  }\n  res.writeHead(404);\n  res.end("Not found");\n});\nserver.listen(3000);\nconsole.log(server.dispatch("GET", "/api/books").status);\nconsole.log(server.dispatch("GET", "/unknown").status);',
      evaluate: (run) => {
        const out = run.stdout.join('\n');
        return run.ok && out.includes('200') && out.includes('404')
          ? { passed: true, message: 'Passed — API returned 200 for /api/books and 404 for /unknown.' }
          : { passed: false, message: 'Ensure your server logs both status 200 and 404.' };
      },
    },
  },
];

export const NODE_REFERENCE: TrackReferenceItem[] = [
  {
    id: 'node-ref-path',
    track: 'nodejs',
    category: 'Core Modules',
    title: 'path module',
    syntax: 'path.join("/app", "data", "books.json")',
    description: 'Safely join, resolve, and inspect file paths across operating systems.',
    example: 'const path = require("path");\nconsole.log(path.join("/app", "data", "books.json"));\nconsole.log(path.extname("books.json"));',
  },
  {
    id: 'node-ref-fs',
    track: 'nodejs',
    category: 'Files',
    title: 'fs/promises',
    syntax: 'const text = await fs.readFile(path, "utf8");',
    description: 'Read and write files asynchronously without blocking the event loop.',
    example: 'const fs = require("fs/promises");\nconsole.log(await fs.readdir("/app"));',
  },
  {
    id: 'node-ref-events',
    track: 'nodejs',
    category: 'Events',
    title: 'EventEmitter',
    syntax: 'emitter.on("evt", fn); emitter.emit("evt", data);',
    description: 'Build event-driven workflows using listeners and emitted payloads.',
    example: 'const { EventEmitter } = require("events");\nconst bus = new EventEmitter();\nbus.on("ping", (n) => console.log("pong", n));\nbus.emit("ping", 1);',
  },
  {
    id: 'node-ref-http',
    track: 'nodejs',
    category: 'HTTP',
    title: 'http.createServer()',
    syntax: 'http.createServer((req, res) => { res.end("ok"); })',
    description: 'Map incoming HTTP requests to status codes, headers, and response bodies.',
    example: 'const http = require("http");\nconst srv = http.createServer((req, res) => {\n  res.writeHead(200, { "content-type": "application/json" });\n  res.end(JSON.stringify({ url: req.url }));\n});\nsrv.listen(3000);',
  },
];

export const NODE_VIZ_SCENARIOS: TrackVizScenario[] = [
  {
    id: 'node-http-cycle',
    track: 'nodejs',
    title: 'HTTP Request Lifecycle',
    question: 'What happens inside Node.js when a client requests GET /api/books?',
    code: `const server = http.createServer(async (req, res) => {
  if (req.method === "GET" && req.url === "/api/books") {
    const raw = await fs.readFile("/app/data/books.json", "utf8");
    res.writeHead(200, { "content-type": "application/json" });
    return res.end(raw);
  }
  res.writeHead(404);
  res.end("Not found");
});`,
    steps: [
      {
        label: 'Incoming Req',
        sublabel: 'Event loop',
        highlightLines: [1],
        explanation: 'A client opens a socket and sends GET /api/books. Node triggers the server request callback.',
        stateSummary: [
          { key: 'req.method', value: 'GET' },
          { key: 'req.url', value: '/api/books' },
        ],
        outputPreview: 'Waiting for route match...',
      },
      {
        label: 'Route Match',
        sublabel: 'If check',
        highlightLines: [2],
        explanation: 'Both method and path match the /api/books handler, skipping the 404 fallback.',
        stateSummary: [
          { key: 'Match', value: 'True' },
          { key: 'Next step', value: 'Async disk read' },
        ],
        outputPreview: 'Entering /api/books handler...',
      },
      {
        label: 'Async Read',
        sublabel: 'Non-blocking',
        highlightLines: [3],
        explanation: 'await fs.readFile delegates reading to the OS. Meanwhile the event loop stays free to serve other users.',
        stateSummary: [
          { key: 'Event loop', value: 'Unblocked' },
          { key: 'File', value: '/app/data/books.json' },
        ],
        outputPreview: 'raw = "[{\\"id\\":1,\\"title\\":\\"Kindred\\"...}]"',
      },
      {
        label: 'Write Head',
        sublabel: '200 OK',
        highlightLines: [4],
        explanation: 'Sets HTTP status 200 and tells the client to parse the body as JSON.',
        stateSummary: [
          { key: 'Status', value: '200' },
          { key: 'Content-Type', value: 'application/json' },
        ],
        outputPreview: 'HTTP/1.1 200 OK\ncontent-type: application/json',
      },
      {
        label: 'res.end()',
        sublabel: 'Complete',
        highlightLines: [5],
        explanation: 'Sends the JSON payload back to the client and closes the HTTP response cleanly.',
        stateSummary: [
          { key: 'Response sent', value: 'Yes' },
          { key: 'Body', value: '3 book records' },
        ],
        outputPreview: '[{ "id": 1, "title": "Kindred", ... }]',
      },
    ],
  },
];
