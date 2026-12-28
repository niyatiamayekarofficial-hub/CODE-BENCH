import type { TrackLesson, TrackReferenceItem, TrackVizScenario } from '../lib/types';

export const JS_LESSONS: TrackLesson[] = [
  {
    id: 'js-vars',
    track: 'javascript',
    number: '01',
    chapter: 'Fundamentals',
    chapterOrder: 1,
    title: 'Variables & Template Literals',
    duration: '3 min',
    summary: 'Declare values with const and let, format text with backticks, and log output.',
    concepts: [
      {
        heading: 'Default to const',
        body: 'Use const whenever a variable should not be reassigned, and let when its value changes over time. Wrap strings in backticks (`) to interpolate ${variables}.',
      },
    ],
    examples: [
      {
        label: 'Template literal',
        code: 'const title = "Kindred";\nlet copies = 2;\ncopies += 1;\nconsole.log(`${title}: ${copies} copies`);',
        note: 'const prevents accidental reassignment bugs.',
      },
    ],
    challenge: 'Declare const lang = "JavaScript" and const year = 2026, then console.log(`${lang} ${year}`).',
    starterCode: 'const lang = "JavaScript";\n',
    hints: [
      'Declare const year = 2026;',
      'Use backticks: console.log(`${lang} ${year}`);',
    ],
    keyTakeaway: 'Prefer const by default, use let for changing values, and use === for strict equality.',
    check: {
      solutionCode: 'const lang = "JavaScript";\nconst year = 2026;\nconsole.log(`${lang} ${year}`);',
      evaluate: (run) =>
        run.ok && run.stdout.join('\n').trim() === 'JavaScript 2026'
          ? { passed: true, message: 'Passed — logged "JavaScript 2026".' }
          : { passed: false, message: 'Expected console output: JavaScript 2026.' },
    },
  },
  {
    id: 'js-conditions',
    track: 'javascript',
    number: '02',
    chapter: 'Fundamentals',
    chapterOrder: 1,
    title: 'Conditions & Strict Equality',
    duration: '3 min',
    summary: 'Avoid subtle coercion bugs with ===, ternaries, and nullish coalescing (??).',
    concepts: [
      {
        heading: 'Always prefer === over ==',
        body: 'Loose equality == silently converts types ("5" == 5 is true). Strict equality === checks both value and type. Use ?? to supply a fallback only for null or undefined.',
      },
    ],
    examples: [
      {
        label: 'Nullish fallback',
        code: 'const discount = 0;\nconsole.log(discount ?? 10); // keeps 0!\nconst label = discount > 0 ? "On Sale" : "Regular";\nconsole.log(label);',
        note: 'Unlike ||, ?? preserves valid falsy values like 0 or "".',
      },
    ],
    challenge: 'Given const stock = 0, use a ternary to log "Out" when stock === 0 or "In Stock" otherwise.',
    starterCode: 'const stock = 0;\nconst msg = stock === 0 ? "" : "";\nconsole.log(msg);',
    hints: [
      'Fill the ternary branches: "Out" and "In Stock".',
    ],
    keyTakeaway: 'Use === for predictable comparisons and ?? for safe defaults.',
    check: {
      solutionCode: 'const stock = 0;\nconst msg = stock === 0 ? "Out" : "In Stock";\nconsole.log(msg);',
      evaluate: (run) =>
        run.ok && run.stdout.join('\n').trim() === 'Out'
          ? { passed: true, message: 'Passed — logged "Out".' }
          : { passed: false, message: 'Expected output: Out.' },
    },
  },
  {
    id: 'js-loops',
    track: 'javascript',
    number: '03',
    chapter: 'Fundamentals',
    chapterOrder: 1,
    title: 'Loops & for...of',
    duration: '3 min',
    summary: 'Iterate cleanly over arrays with for...of or classic index-based for loops.',
    concepts: [
      {
        heading: 'for...of reads values directly',
        body: 'When you do not need the index counter, for (const item of items) is cleaner and less error-prone than managing i++ manually.',
      },
    ],
    examples: [
      {
        label: 'Total prices',
        code: 'const prices = [12, 16, 18];\nlet sum = 0;\nfor (const p of prices) {\n  sum += p;\n}\nconsole.log(sum);',
        note: 'Works with arrays, strings, Sets, and Maps.',
      },
    ],
    challenge: 'Loop over const nums = [2, 4, 6, 8] using for...of and log their total sum (20).',
    starterCode: 'const nums = [2, 4, 6, 8];\nlet total = 0;\n\nconsole.log(total);',
    hints: [
      'Write: for (const n of nums) { total += n; }',
    ],
    keyTakeaway: 'Use for...of for clean readable iteration without off-by-one index bugs.',
    check: {
      solutionCode: 'const nums = [2, 4, 6, 8];\nlet total = 0;\nfor (const n of nums) {\n  total += n;\n}\nconsole.log(total);',
      evaluate: (run) =>
        run.ok && run.stdout.join('\n').trim() === '20'
          ? { passed: true, message: 'Passed — total is 20.' }
          : { passed: false, message: 'Expected output: 20.' },
    },
  },
  {
    id: 'js-functions',
    track: 'javascript',
    number: '04',
    chapter: 'Functions & Data',
    chapterOrder: 2,
    title: 'Arrow Functions',
    duration: '3 min',
    summary: 'Write concise functions with arrow syntax, default parameters, and implicit returns.',
    concepts: [
      {
        heading: 'Implicit return for one-liners',
        body: 'When an arrow function body is a single expression without curly braces, JavaScript returns it automatically: const double = (n) => n * 2;',
      },
    ],
    examples: [
      {
        label: 'Arrow with default',
        code: 'const greet = (name = "Reader") => `Welcome, ${name}`;\nconsole.log(greet());\nconsole.log(greet("Kenji"));',
        note: 'Default parameters kick in only when an argument is undefined.',
      },
    ],
    challenge: 'Create an arrow function const square = (n) => ... that returns n * n, and log square(7).',
    starterCode: 'const square = (n) => ;\nconsole.log(square(7));',
    hints: [
      'const square = (n) => n * n;',
    ],
    keyTakeaway: 'Arrow functions keep callbacks and helper expressions compact and readable.',
    check: {
      solutionCode: 'const square = (n) => n * n;\nconsole.log(square(7));',
      evaluate: (run) =>
        run.ok && run.stdout.join('\n').trim() === '49'
          ? { passed: true, message: 'Passed — square(7) logged 49.' }
          : { passed: false, message: 'Expected output: 49.' },
    },
  },
  {
    id: 'js-arrays',
    track: 'javascript',
    number: '05',
    chapter: 'Functions & Data',
    chapterOrder: 2,
    title: 'map, filter & reduce',
    duration: '5 min',
    summary: 'Transform arrays functionally without mutating the original data.',
    concepts: [
      {
        heading: 'The big three array methods',
        body: 'filter keeps matching items, map reshapes each item into a new array of the same length, and reduce folds the entire array into a single value like a sum.',
      },
    ],
    examples: [
      {
        label: 'Chain filter + map + reduce',
        code: 'const orders = [{ status: "done", total: 20 }, { status: "open", total: 50 }, { status: "done", total: 35 }];\nconst rev = orders\n  .filter((o) => o.status === "done")\n  .map((o) => o.total)\n  .reduce((sum, n) => sum + n, 0);\nconsole.log(rev);',
        note: 'Just like a SQL WHERE + SELECT + SUM pipeline!',
      },
    ],
    challenge: 'Use .filter() and .reduce() on books to log the total price of books where inStock is true.',
    starterCode: 'const books = [\n  { title: "Kindred", price: 16, inStock: true },\n  { title: "Wood", price: 15, inStock: false },\n  { title: "Cities", price: 14, inStock: true }\n];\nconst total = books\n  .filter((b) => )\n  .reduce((acc, b) => acc + b.price, 0);\nconsole.log(total);',
    hints: [
      'Filter with b.inStock (or b.inStock === true).',
      '16 + 14 should log 30.',
    ],
    keyTakeaway: 'Chaining filter, map, and reduce reads cleanly and avoids mutating inputs.',
    check: {
      solutionCode: 'const books = [\n  { title: "Kindred", price: 16, inStock: true },\n  { title: "Wood", price: 15, inStock: false },\n  { title: "Cities", price: 14, inStock: true }\n];\nconst total = books\n  .filter((b) => b.inStock)\n  .reduce((acc, b) => acc + b.price, 0);\nconsole.log(total);',
      evaluate: (run) =>
        run.ok && run.stdout.join('\n').trim() === '30'
          ? { passed: true, message: 'Passed — summed in-stock books to 30.' }
          : { passed: false, message: 'Expected output: 30.' },
    },
  },
  {
    id: 'js-objects',
    track: 'javascript',
    number: '06',
    chapter: 'Modern ES6+',
    chapterOrder: 3,
    title: 'Objects, Destructuring & Spread',
    duration: '4 min',
    summary: 'Unpack object properties cleanly and copy/update objects without mutating originals.',
    concepts: [
      {
        heading: 'Destructure and spread (...)',
        body: 'const { title, price } = book extracts properties straight into local constants. { ...book, price: 19 } returns a fresh copy with one updated field.',
      },
    ],
    examples: [
      {
        label: 'Immutable update',
        code: 'const book = { title: "Dune", price: 18, stock: 3 };\nconst updated = { ...book, price: 20 };\nconsole.log(book.price, updated.price);',
        note: 'The original book object keeps price 18.',
      },
    ],
    challenge: 'Destructure name and city from reader, then log `${name} - ${city}`.',
    starterCode: 'const reader = { name: "Priya", city: "Seattle", tier: "Member" };\nconst { } = reader;\nconsole.log(`${name} - ${city}`);',
    hints: [
      'Write: const { name, city } = reader;',
    ],
    keyTakeaway: 'Destructuring cuts repetition, and spread (...) keeps state updates immutable.',
    check: {
      solutionCode: 'const reader = { name: "Priya", city: "Seattle", tier: "Member" };\nconst { name, city } = reader;\nconsole.log(`${name} - ${city}`);',
      evaluate: (run) =>
        run.ok && run.stdout.join('\n').trim() === 'Priya - Seattle'
          ? { passed: true, message: 'Passed — logged "Priya - Seattle".' }
          : { passed: false, message: 'Expected output: Priya - Seattle.' },
    },
  },
  {
    id: 'js-closures',
    track: 'javascript',
    number: '07',
    chapter: 'Modern ES6+',
    chapterOrder: 3,
    title: 'Scope & Closures',
    duration: '4 min',
    summary: 'Understand how inner functions remember variables from the scope where they were created.',
    concepts: [
      {
        heading: 'Private state via closures',
        body: 'When a function returns another function, the inner function retains access to the outer function\'s local variables — even after the outer function finishes running.',
      },
    ],
    examples: [
      {
        label: 'Counter factory',
        code: 'function makeCounter(start = 0) {\n  let count = start;\n  return () => ++count;\n}\nconst next = makeCounter(10);\nconsole.log(next(), next());',
        note: 'Nothing outside can accidentally overwrite count.',
      },
    ],
    challenge: 'Use makeMultiplier(factor) to return (n) => n * factor. Create const triple = makeMultiplier(3) and log triple(6).',
    starterCode: 'function makeMultiplier(factor) {\n  return (n) => ;\n}\nconst triple = makeMultiplier(3);\nconsole.log(triple(6));',
    hints: [
      'Return n * factor inside the inner arrow function.',
    ],
    keyTakeaway: 'Closures let functions carry private configuration and state with them.',
    check: {
      solutionCode: 'function makeMultiplier(factor) {\n  return (n) => n * factor;\n}\nconst triple = makeMultiplier(3);\nconsole.log(triple(6));',
      evaluate: (run) =>
        run.ok && run.stdout.join('\n').trim() === '18'
          ? { passed: true, message: 'Passed — triple(6) logged 18.' }
          : { passed: false, message: 'Expected output: 18.' },
    },
  },
  {
    id: 'js-classes',
    track: 'javascript',
    number: '08',
    chapter: 'Modern ES6+',
    chapterOrder: 3,
    title: 'Classes & Methods',
    duration: '4 min',
    summary: 'Build stateful blueprints with class, constructor, and instance methods.',
    concepts: [
      {
        heading: 'this refers to the instance',
        body: 'Inside a class method, this gives access to properties assigned inside constructor().',
      },
    ],
    examples: [
      {
        label: 'Shelf tracker',
        code: 'class Cart {\n  constructor() { this.items = []; }\n  add(title) { this.items.push(title); }\n  count() { return this.items.length; }\n}\nconst c = new Cart();\nc.add("Kindred");\nconsole.log(c.count());',
        note: 'Always instantiate classes with the new keyword.',
      },
    ],
    challenge: 'Complete class Book with a method summary() returning `${this.title} ($${this.price})`. Log new Book("Kindred", 16).summary().',
    starterCode: 'class Book {\n  constructor(title, price) {\n    this.title = title;\n    this.price = price;\n  }\n  summary() {\n    \n  }\n}\nconsole.log(new Book("Kindred", 16).summary());',
    hints: [
      'Return `${this.title} ($${this.price})`;',
    ],
    keyTakeaway: 'ES6 classes give clean syntax for bundling data and behavior on objects.',
    check: {
      solutionCode: 'class Book {\n  constructor(title, price) {\n    this.title = title;\n    this.price = price;\n  }\n  summary() {\n    return `${this.title} ($${this.price})`;\n  }\n}\nconsole.log(new Book("Kindred", 16).summary());',
      evaluate: (run) =>
        run.ok && run.stdout.join('\n').trim() === 'Kindred ($16)'
          ? { passed: true, message: 'Passed — logged "Kindred ($16)".' }
          : { passed: false, message: 'Expected output: Kindred ($16).' },
    },
  },
  {
    id: 'js-errors',
    track: 'javascript',
    number: '09',
    chapter: 'Async & Reliability',
    chapterOrder: 4,
    title: 'Error Handling with try / catch',
    duration: '3 min',
    summary: 'Guard risky operations like JSON.parse() with try / catch / finally.',
    concepts: [
      {
        heading: 'Fail predictably',
        body: 'JSON.parse throws a SyntaxError if input is malformed. Wrapping it in try/catch lets you recover cleanly and read err.message.',
      },
    ],
    examples: [
      {
        label: 'Safe JSON parse',
        code: 'try {\n  const data = JSON.parse("{bad}");\n  console.log(data);\n} catch (err) {\n  console.log("Fallback used:", err.name);\n}',
        note: 'The finally block (if added) always runs whether an error happened or not.',
      },
    ],
    challenge: 'Catch the error from JSON.parse("invalid") and log "Parse failed".',
    starterCode: 'try {\n  JSON.parse("invalid");\n} catch (err) {\n  \n}',
    hints: [
      'Add console.log("Parse failed"); inside the catch block.',
    ],
    keyTakeaway: 'Use try/catch around JSON parsing, I/O, and network calls.',
    check: {
      solutionCode: 'try {\n  JSON.parse("invalid");\n} catch (err) {\n  console.log("Parse failed");\n}',
      evaluate: (run) =>
        run.ok && run.stdout.join('\n').trim() === 'Parse failed'
          ? { passed: true, message: 'Passed — caught malformed JSON cleanly.' }
          : { passed: false, message: 'Expected output: Parse failed.' },
    },
  },
  {
    id: 'js-async',
    track: 'javascript',
    number: '10',
    chapter: 'Async & Reliability',
    chapterOrder: 4,
    title: 'Promises & Async / Await',
    duration: '5 min',
    summary: 'Write asynchronous code that reads top-to-bottom with Promises, await, and Promise.all.',
    concepts: [
      {
        heading: 'Promises represent future values',
        body: 'await pauses the current async function until a Promise resolves without blocking the rest of the runtime. Use Promise.all([...]) to wait for independent tasks in parallel.',
      },
    ],
    examples: [
      {
        label: 'Parallel promises',
        code: 'const getA = () => Promise.resolve(12);\nconst getB = () => Promise.resolve(8);\nconst [a, b] = await Promise.all([getA(), getB()]);\nconsole.log(a + b);',
        note: 'Promise.all resolves to an array matching the input order.',
      },
    ],
    challenge: 'Await fetchBook() which returns Promise.resolve({ title: "Dune" }), and log its title.',
    starterCode: 'const fetchBook = () => Promise.resolve({ title: "Dune" });\nconst book = ;\nconsole.log(book.title);',
    hints: [
      'Use await fetchBook();',
    ],
    keyTakeaway: 'async/await makes Promise workflows read clearly like synchronous code.',
    check: {
      solutionCode: 'const fetchBook = () => Promise.resolve({ title: "Dune" });\nconst book = await fetchBook();\nconsole.log(book.title);',
      evaluate: (run) =>
        run.ok && run.stdout.join('\n').trim() === 'Dune'
          ? { passed: true, message: 'Passed — awaited Promise and logged "Dune".' }
          : { passed: false, message: 'Expected output: Dune.' },
    },
  },
];

export const JS_REFERENCE: TrackReferenceItem[] = [
  {
    id: 'js-ref-arrays',
    track: 'javascript',
    category: 'Arrays',
    title: 'map, filter, reduce',
    syntax: 'arr.filter(fn).map(fn).reduce(fn, init)',
    description: 'Transform and aggregate arrays cleanly without mutating the source array.',
    example: 'const nums = [1, 2, 3, 4, 5];\nconsole.log(nums.filter(n => n > 2).map(n => n * 10));',
  },
  {
    id: 'js-ref-destruct',
    track: 'javascript',
    category: 'ES6+',
    title: 'Destructuring & Spread',
    syntax: 'const { a, b } = obj; const copy = { ...obj, a: 2 };',
    description: 'Extract keys concisely and produce updated copies immutably.',
    example: 'const book = { title: "Dune", price: 18 };\nconst sale = { ...book, price: 14 };\nconsole.log(sale);',
  },
  {
    id: 'js-ref-closure',
    track: 'javascript',
    category: 'Functions',
    title: 'Closures',
    syntax: 'const make = (x) => (y) => x + y;',
    description: 'Inner functions retain access to outer lexical variables.',
    example: 'const add10 = ((x) => (y) => x + y)(10);\nconsole.log(add10(5));',
  },
  {
    id: 'js-ref-async',
    track: 'javascript',
    category: 'Async',
    title: 'async / await & Promise.all',
    syntax: 'const [a, b] = await Promise.all([p1, p2]);',
    description: 'Wait for promises clearly in sequence or concurrently.',
    example: 'const [a, b] = await Promise.all([Promise.resolve(15), Promise.resolve(25)]);\nconsole.log("Total:", a + b);',
  },
];

export const JS_VIZ_SCENARIOS: TrackVizScenario[] = [
  {
    id: 'js-array-chain',
    track: 'javascript',
    title: 'Array Pipeline',
    question: 'How does data flow through .filter(), .map(), and .reduce() without mutating the source?',
    code: `const books = [
  { title: "Kindred", price: 16, inStock: true },
  { title: "Wood", price: 15, inStock: false },
  { title: "Cities", price: 14, inStock: true }
];
const total = books
  .filter(b => b.inStock)
  .map(b => b.price)
  .reduce((sum, p) => sum + p, 0);
console.log(total);`,
    steps: [
      {
        label: 'Source Array',
        sublabel: '3 objects',
        highlightLines: [1, 2, 3, 4, 5],
        explanation: 'books holds 3 objects. None of the chained methods will modify this original array.',
        stateSummary: [
          { key: 'Length', value: '3 items' },
          { key: 'Mutated?', value: 'No' },
        ],
        outputPreview: '[{ Kindred, 16, true }, { Wood, 15, false }, { Cities, 14, true }]',
      },
      {
        label: '.filter()',
        sublabel: '2 objects',
        highlightLines: [7],
        explanation: 'Keeps only books where inStock is true. "Wood" is filtered out into a brand-new array.',
        stateSummary: [
          { key: 'Length', value: '2 items' },
          { key: 'Removed', value: 'Wood (inStock: false)' },
        ],
        outputPreview: '[{ Kindred, 16, true }, { Cities, 14, true }]',
      },
      {
        label: '.map()',
        sublabel: '2 numbers',
        highlightLines: [8],
        explanation: 'Transforms each book object into just its numeric price.',
        stateSummary: [
          { key: 'Length', value: '2 items' },
          { key: 'Shape', value: 'number[]' },
        ],
        outputPreview: '[16, 14]',
      },
      {
        label: '.reduce()',
        sublabel: '1 number',
        highlightLines: [9],
        explanation: 'Starts sum at 0, adds 16 -> 16, then adds 14 -> 30.',
        stateSummary: [
          { key: 'Initial', value: '0' },
          { key: 'Result', value: '30' },
        ],
        outputPreview: '30',
      },
      {
        label: 'console.log',
        sublabel: 'Output',
        highlightLines: [10],
        explanation: 'Prints the final computed total.',
        stateSummary: [
          { key: 'total', value: '30' },
          { key: 'books.length', value: 'Still 3!' },
        ],
        outputPreview: '30',
      },
    ],
  },
];
