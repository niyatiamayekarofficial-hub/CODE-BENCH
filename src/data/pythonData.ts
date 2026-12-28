import type { TrackLesson, TrackReferenceItem, TrackVizScenario } from '../lib/types';

export const PYTHON_LESSONS: TrackLesson[] = [
  {
    id: 'py-print-vars',
    track: 'python',
    number: '01',
    chapter: 'Foundations',
    chapterOrder: 1,
    title: 'Print, Variables & Types',
    duration: '3 min',
    summary: 'Store values in variables, format output with f-strings, and inspect types cleanly.',
    concepts: [
      {
        heading: 'No type declarations needed',
        body: 'Assign any value with =. Python infers whether it is an int, float, str, or bool. Put an f before quotes to insert variables right inside {braces}.',
      },
    ],
    examples: [
      {
        label: 'Greeting with f-string',
        code: 'name = "Maya"\nbooks = 4\nprint(f"{name} read {books} books.")',
        note: 'f-strings are the cleanest way to combine text and variables in modern Python.',
      },
    ],
    challenge: 'Create variables city = "Portland" and year = 2026, then print: Portland 2026',
    starterCode: 'city = \nyear = \nprint(f"")',
    hints: [
      'Wrap text in quotes: city = "Portland"',
      'print(f"{city} {year}")',
    ],
    keyTakeaway: 'Use clear variable names and f-strings to format readable output.',
    check: {
      solutionCode: 'city = "Portland"\nyear = 2026\nprint(f"{city} {year}")',
      evaluate: (run) =>
        run.ok && run.stdout.join('\n').trim() === 'Portland 2026'
          ? { passed: true, message: 'Passed — printed "Portland 2026".' }
          : { passed: false, message: 'Expected output: Portland 2026.' },
    },
  },
  {
    id: 'py-strings',
    track: 'python',
    number: '02',
    chapter: 'Foundations',
    chapterOrder: 1,
    title: 'Strings & Slicing',
    duration: '3 min',
    summary: 'Transform text with methods like .strip() and .upper(), and slice substrings with [start:stop].',
    concepts: [
      {
        heading: 'Indexes start at 0',
        body: 'Slice s[0:4] grabs characters 0, 1, 2, 3 (stopping before 4). Negative index s[-1] grabs the last character, and s[::-1] reverses a string.',
      },
    ],
    examples: [
      {
        label: 'Clean and reverse',
        code: 'word = "  python  "\nclean = word.strip().upper()\nprint(clean)\nprint(clean[0:3])',
        note: 'String methods never mutate the original string — they return a new one.',
      },
    ],
    challenge: 'Given text = "  code bench  ", strip the spaces, uppercase it, and print the result.',
    starterCode: 'text = "  code bench  "\n',
    hints: [
      'Chain .strip() and .upper() together.',
      'print(text.strip().upper())',
    ],
    keyTakeaway: 'Chain .strip(), .lower()/.upper(), and slicing to clean raw text fast.',
    check: {
      solutionCode: 'text = "  code bench  "\nprint(text.strip().upper())',
      evaluate: (run) =>
        run.ok && run.stdout.join('\n').trim() === 'CODE BENCH'
          ? { passed: true, message: 'Passed — printed "CODE BENCH".' }
          : { passed: false, message: 'Expected output: CODE BENCH.' },
    },
  },
  {
    id: 'py-conditions',
    track: 'python',
    number: '03',
    chapter: 'Foundations',
    chapterOrder: 1,
    title: 'Conditions & Indentation',
    duration: '4 min',
    summary: 'Branch logic using if, elif, and else with Python indentation rules.',
    concepts: [
      {
        heading: 'Whitespace defines blocks',
        body: 'Python uses colons (:) and 4 spaces of indentation instead of curly braces. Combine rules with readable words: and, or, and not.',
      },
    ],
    examples: [
      {
        label: 'Price tier',
        code: 'price = 16.5\nif price < 15:\n    print("Value")\nelif price < 18:\n    print("Standard")\nelse:\n    print("Premium")',
        note: 'Python runs only the first branch whose condition is True.',
      },
    ],
    challenge: 'Set score = 84. Print "Pass" if score >= 60, otherwise print "Retry".',
    starterCode: 'score = 84\n',
    hints: [
      'Use if score >= 60: followed by an indented print("Pass")',
      'Add else: with an indented print("Retry")',
    ],
    keyTakeaway: 'Every if/elif/else line ends with a colon, and its body must be indented 4 spaces.',
    check: {
      solutionCode: 'score = 84\nif score >= 60:\n    print("Pass")\nelse:\n    print("Retry")',
      evaluate: (run) =>
        run.ok && run.stdout.join('\n').trim() === 'Pass'
          ? { passed: true, message: 'Passed — branch evaluated correctly.' }
          : { passed: false, message: 'Expected output: Pass.' },
    },
  },
  {
    id: 'py-loops',
    track: 'python',
    number: '04',
    chapter: 'Control & Collections',
    chapterOrder: 2,
    title: 'Loops & Range',
    duration: '4 min',
    summary: 'Repeat work over lists or number sequences using for, range(), and accumulators.',
    concepts: [
      {
        heading: 'range(start, stop) stops before stop',
        body: 'range(1, 6) yields 1, 2, 3, 4, 5. Pair a loop with a running total variable (like total = 0) to aggregate values.',
      },
    ],
    examples: [
      {
        label: 'Loop with enumerate',
        code: 'genres = ["Sci-Fi", "Fiction", "Fantasy"]\nfor i, g in enumerate(genres, 1):\n    print(f"{i}. {g}")',
        note: 'enumerate gives you both the index and the item cleanly.',
      },
    ],
    challenge: 'Sum the integers from 1 to 5 using a for loop and range(1, 6), then print the total (15).',
    starterCode: 'total = 0\nfor n in range(1, 6):\n    \nprint(total)',
    hints: [
      'Inside the loop, add n to total: total += n',
      'Make sure print(total) is NOT indented so it runs once after the loop.',
    ],
    keyTakeaway: 'Watch indentation closely: code inside a loop runs every iteration; unindented code runs once after.',
    check: {
      solutionCode: 'total = 0\nfor n in range(1, 6):\n    total += n\nprint(total)',
      evaluate: (run) =>
        run.ok && run.stdout.join('\n').trim() === '15'
          ? { passed: true, message: 'Passed — loop summed 1+2+3+4+5 = 15.' }
          : { passed: false, message: 'Expected output: 15.' },
    },
  },
  {
    id: 'py-lists',
    track: 'python',
    number: '05',
    chapter: 'Control & Collections',
    chapterOrder: 2,
    title: 'Lists & Comprehensions',
    duration: '4 min',
    summary: 'Store ordered collections in lists and transform them concisely with list comprehensions.',
    concepts: [
      {
        heading: 'One-line transformations',
        body: 'A list comprehension builds a new list from an existing iterable: [x * 2 for x in nums if x > 0] reads almost like plain English.',
      },
    ],
    examples: [
      {
        label: 'Filter and double',
        code: 'nums = [1, 2, 3, 4, 5]\nevens_doubled = [n * 2 for n in nums if n % 2 == 0]\nprint(evens_doubled)',
        note: 'Replaces 4 lines of loop + append boilerplate with one clear expression.',
      },
    ],
    challenge: 'From prices = [12, 16, 19, 14, 21], build a list called high containing only prices >= 16, and print it.',
    starterCode: 'prices = [12, 16, 19, 14, 21]\nhigh = [ ]\nprint(high)',
    hints: [
      'Pattern: [p for p in prices if p >= 16]',
      'Expected printed list: [16, 19, 21]',
    ],
    keyTakeaway: 'List comprehensions make mapping and filtering collections crisp and readable.',
    check: {
      solutionCode: 'prices = [12, 16, 19, 14, 21]\nhigh = [p for p in prices if p >= 16]\nprint(high)',
      evaluate: (run) =>
        run.ok && run.stdout.join('\n').trim() === '[16, 19, 21]'
          ? { passed: true, message: 'Passed — produced [16, 19, 21].' }
          : { passed: false, message: 'Expected output: [16, 19, 21].' },
    },
  },
  {
    id: 'py-dicts',
    track: 'python',
    number: '06',
    chapter: 'Control & Collections',
    chapterOrder: 2,
    title: 'Dictionaries & Sets',
    duration: '4 min',
    summary: 'Map keys to values with dicts and deduplicate items quickly with sets.',
    concepts: [
      {
        heading: 'Safe lookups with .get()',
        body: 'book["missing"] raises a KeyError. book.get("missing", 0) safely returns a default fallback when a key is not present — ideal for counting frequencies.',
      },
    ],
    examples: [
      {
        label: 'Count genres',
        code: 'items = ["Sci-Fi", "Fiction", "Sci-Fi"]\ncounts = {}\nfor g in items:\n    counts[g] = counts.get(g, 0) + 1\nprint(counts)',
        note: 'dict.get(key, 0) initializes unseen keys automatically.',
      },
    ],
    challenge: 'Given stock = {"Kindred": 4, "Dune": 2}, add "Americanah": 5 and print stock["Americanah"].',
    starterCode: 'stock = {"Kindred": 4, "Dune": 2}\n',
    hints: [
      'Assign a new key with stock["Americanah"] = 5',
      'Then print(stock["Americanah"])',
    ],
    keyTakeaway: 'Dictionaries give instant key-value lookups; sets guarantee unique values.',
    check: {
      solutionCode: 'stock = {"Kindred": 4, "Dune": 2}\nstock["Americanah"] = 5\nprint(stock["Americanah"])',
      evaluate: (run) =>
        run.ok && run.stdout.join('\n').trim() === '5'
          ? { passed: true, message: 'Passed — printed 5.' }
          : { passed: false, message: 'Expected output: 5.' },
    },
  },
  {
    id: 'py-functions',
    track: 'python',
    number: '07',
    chapter: 'Functions & Abstraction',
    chapterOrder: 3,
    title: 'Functions & Return',
    duration: '4 min',
    summary: 'Package reusable logic with def, default arguments, and return values.',
    concepts: [
      {
        heading: 'return vs print',
        body: 'print shows text to a human; return hands a computed value back to your program so callers can store, test, or combine it.',
      },
    ],
    examples: [
      {
        label: 'Discount helper',
        code: 'def apply_discount(price, pct=10):\n    return round(price * (1 - pct / 100), 2)\n\nprint(apply_discount(20))\nprint(apply_discount(20, 25))',
        note: 'Default parameters let callers omit common arguments.',
      },
    ],
    challenge: 'Write a function add_tax(price, rate=0.1) that returns round(price * (1 + rate), 2). Print add_tax(20).',
    starterCode: 'def add_tax(price, rate=0.1):\n    \nprint(add_tax(20))',
    hints: [
      'Return round(price * (1 + rate), 2)',
      'add_tax(20) should output 22 or 22.0.',
    ],
    keyTakeaway: 'Small pure functions that return values are easy to read, reuse, and verify.',
    check: {
      solutionCode: 'def add_tax(price, rate=0.1):\n    return round(price * (1 + rate), 2)\n\nprint(add_tax(20))',
      evaluate: (run) => {
        const num = Number(run.stdout.join('\n').trim());
        return run.ok && Math.abs(num - 22) < 0.01
          ? { passed: true, message: 'Passed — add_tax(20) returned 22.' }
          : { passed: false, message: 'Expected output: 22.' };
      },
    },
  },
  {
    id: 'py-lambdas',
    track: 'python',
    number: '08',
    chapter: 'Functions & Abstraction',
    chapterOrder: 3,
    title: 'Lambdas & Sorting Keys',
    duration: '4 min',
    summary: 'Write short inline functions with lambda to sort and filter complex records.',
    concepts: [
      {
        heading: 'Functions as arguments',
        body: 'sorted(items, key=lambda x: x["price"]) tells Python what value to compare when sorting dictionaries or custom objects.',
      },
    ],
    examples: [
      {
        label: 'Sort words by length',
        code: 'words = ["python", "sql", "javascript", "go"]\nprint(sorted(words, key=lambda w: len(w)))',
        note: 'A lambda holds a single expression and returns its result automatically.',
      },
    ],
    challenge: 'Sort books by price ascending using sorted(..., key=lambda b: b["price"]) and print the first book title.',
    starterCode: 'books = [{"title": "Americanah", "price": 18}, {"title": "Earthsea", "price": 14}, {"title": "Kindred", "price": 16}]\nordered = sorted(books, key=lambda b: )\nprint(ordered[0]["title"])',
    hints: [
      'Complete the lambda with b["price"].',
      'The cheapest book is Earthsea.',
    ],
    keyTakeaway: 'Use lambda with sorted(), map(), and filter() for concise one-line logic.',
    check: {
      solutionCode: 'books = [{"title": "Americanah", "price": 18}, {"title": "Earthsea", "price": 14}, {"title": "Kindred", "price": 16}]\nordered = sorted(books, key=lambda b: b["price"])\nprint(ordered[0]["title"])',
      evaluate: (run) =>
        run.ok && run.stdout.join('\n').trim() === 'Earthsea'
          ? { passed: true, message: 'Passed — cheapest book is Earthsea.' }
          : { passed: false, message: 'Expected output: Earthsea.' },
    },
  },
  {
    id: 'py-classes',
    track: 'python',
    number: '09',
    chapter: 'Real-World Python',
    chapterOrder: 4,
    title: 'Classes & Objects',
    duration: '4 min',
    summary: 'Bundle related data and behavior together using class, __init__, and self.',
    concepts: [
      {
        heading: 'Blueprints for objects',
        body: '__init__ runs when you create a new instance. The first parameter self refers to that specific object so you can attach attributes like self.title.',
      },
    ],
    examples: [
      {
        label: 'Book class',
        code: 'class Book:\n    def __init__(self, title, price):\n        self.title = title\n        self.price = price\n\n    def label(self):\n        return f"{self.title} (${self.price})"\n\nb = Book("Kindred", 16)\nprint(b.label())',
        note: 'Python passes self automatically when you call b.label().',
      },
    ],
    challenge: 'Create a class Reader with __init__(self, name) and a method greet(self) returning f"Hi, {self.name}". Print Reader("Linnea").greet().',
    starterCode: 'class Reader:\n    def __init__(self, name):\n        self.name = name\n\n    def greet(self):\n        \n\nr = Reader("Linnea")\nprint(r.greet())',
    hints: [
      'Inside greet, return f"Hi, {self.name}"',
      'Make sure return is indented 8 spaces (inside the method).',
    ],
    keyTakeaway: 'Classes organize state (attributes) and behavior (methods) into reusable blueprints.',
    check: {
      solutionCode: 'class Reader:\n    def __init__(self, name):\n        self.name = name\n\n    def greet(self):\n        return f"Hi, {self.name}"\n\nr = Reader("Linnea")\nprint(r.greet())',
      evaluate: (run) =>
        run.ok && run.stdout.join('\n').trim() === 'Hi, Linnea'
          ? { passed: true, message: 'Passed — printed "Hi, Linnea".' }
          : { passed: false, message: 'Expected output: Hi, Linnea.' },
    },
  },
  {
    id: 'py-errors',
    track: 'python',
    number: '10',
    chapter: 'Real-World Python',
    chapterOrder: 4,
    title: 'Handling Errors with try / except',
    duration: '4 min',
    summary: 'Catch runtime errors gracefully so invalid input does not crash your program.',
    concepts: [
      {
        heading: 'Target specific errors',
        body: 'Wrap risky operations inside try: and catch specific exceptions like ZeroDivisionError or ValueError inside except: rather than hiding bugs silently.',
      },
    ],
    examples: [
      {
        label: 'Safe division',
        code: 'def safe_div(a, b):\n    try:\n        return a / b\n    except ZeroDivisionError:\n        return 0\n\nprint(safe_div(10, 0))',
        note: 'Returns a safe fallback instead of halting execution.',
      },
    ],
    challenge: 'Wrap int("abc") inside try/except ValueError and print "Invalid number" inside the except block.',
    starterCode: 'try:\n    n = int("abc")\nexcept ValueError:\n    ',
    hints: [
      'Add print("Invalid number") indented under except ValueError:.',
    ],
    keyTakeaway: 'Catch specific exceptions so programs recover predictably from bad data.',
    check: {
      solutionCode: 'try:\n    n = int("abc")\nexcept ValueError:\n    print("Invalid number")',
      evaluate: (run) =>
        run.ok && run.stdout.join('\n').trim() === 'Invalid number'
          ? { passed: true, message: 'Passed — caught ValueError cleanly.' }
          : { passed: false, message: 'Expected output: Invalid number.' },
    },
  },
];

export const PYTHON_REFERENCE: TrackReferenceItem[] = [
  {
    id: 'py-ref-fstr',
    track: 'python',
    category: 'Basics',
    title: 'f-strings',
    syntax: 'f"Total: {price:.2f}"',
    description: 'Embed expressions directly inside string literals with optional formatting.',
    example: 'item = "Kindred"\nprice = 15.99\nprint(f"{item}: ${price:.2f}")',
  },
  {
    id: 'py-ref-comp',
    track: 'python',
    category: 'Collections',
    title: 'List Comprehension',
    syntax: '[expr for x in items if cond]',
    description: 'Map and filter lists into a new list in one readable line.',
    example: 'nums = [1, 2, 3, 4, 5, 6]\nprint([n * n for n in nums if n % 2 == 0])',
  },
  {
    id: 'py-ref-dict',
    track: 'python',
    category: 'Collections',
    title: 'dict.get() & .items()',
    syntax: 'counts[k] = counts.get(k, 0) + 1',
    description: 'Safely read optional keys and iterate key-value pairs together.',
    example: 'genres = ["Sci-Fi", "Fiction", "Sci-Fi"]\ncounts = {}\nfor g in genres:\n    counts[g] = counts.get(g, 0) + 1\nfor k, v in counts.items():\n    print(k, v)',
  },
  {
    id: 'py-ref-def',
    track: 'python',
    category: 'Functions',
    title: 'def & lambda',
    syntax: 'def fn(a, b=1): return a + b',
    description: 'Define reusable named functions or inline single-expression lambdas.',
    example: 'words = ["sql", "python", "node"]\nprint(sorted(words, key=lambda w: len(w)))',
  },
  {
    id: 'py-ref-try',
    track: 'python',
    category: 'Errors',
    title: 'try / except',
    syntax: 'try: ... except ValueError: ...',
    description: 'Handle expected runtime errors without crashing the script.',
    example: 'try:\n    print(10 / 0)\nexcept ZeroDivisionError:\n    print("Cannot divide by zero")',
  },
];

export const PYTHON_VIZ_SCENARIOS: TrackVizScenario[] = [
  {
    id: 'py-loop-state',
    track: 'python',
    title: 'Accumulator Loop',
    question: 'How do variables evolve on each pass of a Python for loop?',
    code: `prices = [12, 18, 15]
total = 0
for price in prices:
    if price >= 15:
        total += price
print(f"Total: {total}")`,
    steps: [
      {
        label: 'Setup',
        sublabel: 'Init vars',
        highlightLines: [1, 2],
        explanation: 'Python allocates the prices list and initializes total to 0 before looping.',
        stateSummary: [
          { key: 'prices', value: '[12, 18, 15]' },
          { key: 'total', value: '0' },
        ],
        outputPreview: '(no output yet)',
      },
      {
        label: 'Pass 1',
        sublabel: 'price = 12',
        highlightLines: [3, 4],
        explanation: '12 is not >= 15, so Python skips the indented total += price line.',
        stateSummary: [
          { key: 'price', value: '12' },
          { key: 'price >= 15', value: 'False' },
          { key: 'total', value: '0' },
        ],
        outputPreview: '(no output yet)',
      },
      {
        label: 'Pass 2',
        sublabel: 'price = 18',
        highlightLines: [3, 4, 5],
        explanation: '18 >= 15 is True, so Python adds 18 onto total.',
        stateSummary: [
          { key: 'price', value: '18' },
          { key: 'price >= 15', value: 'True' },
          { key: 'total', value: '18' },
        ],
        outputPreview: '(no output yet)',
      },
      {
        label: 'Pass 3',
        sublabel: 'price = 15',
        highlightLines: [3, 4, 5],
        explanation: '15 >= 15 is True, so total becomes 18 + 15 = 33.',
        stateSummary: [
          { key: 'price', value: '15' },
          { key: 'price >= 15', value: 'True' },
          { key: 'total', value: '33' },
        ],
        outputPreview: '(no output yet)',
      },
      {
        label: 'Print',
        sublabel: 'Done',
        highlightLines: [6],
        explanation: 'The loop finishes. Python executes the unindented print line using the f-string.',
        stateSummary: [
          { key: 'total', value: '33' },
          { key: 'Loop', value: 'Finished' },
        ],
        outputPreview: 'Total: 33',
      },
    ],
  },
];
