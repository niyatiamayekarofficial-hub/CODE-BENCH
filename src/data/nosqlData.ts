import type { TrackLesson, TrackReferenceItem, TrackVizScenario } from '../lib/types';

export const NOSQL_LESSONS: TrackLesson[] = [
  {
    id: 'nosql-documents',
    track: 'nosql',
    number: '01',
    chapter: 'Document Basics',
    chapterOrder: 1,
    title: 'Documents & Collections',
    duration: '3 min',
    summary: 'See how NoSQL stores flexible JSON documents inside collections instead of rigid tables.',
    concepts: [
      {
        heading: 'Tables vs Collections',
        body: 'In SQL, rows live inside tables with fixed columns. In a document database like MongoDB, JSON-like documents live inside collections. Each document can hold nested objects (like author.name) and arrays (like tags).',
      },
      {
        heading: 'Reading a collection with find()',
        body: 'Call db.<collection>.find() to return every document in a collection. Our bookshop database includes books, customers, and orders collections.',
      },
    ],
    examples: [
      {
        label: 'List all books',
        code: 'db.books.find()',
        note: 'Each book embeds its author object and tags array right inside the document.',
      },
      {
        label: 'Fetch one document',
        code: 'db.books.findOne({ title: "Kindred" })',
        note: 'findOne returns the first matching document instead of a list.',
      },
    ],
    challenge: 'Return every document from the customers collection.',
    starterCode: 'db.',
    hints: [
      'Use the customers collection: db.customers',
      'Call .find() with no filter: db.customers.find()',
    ],
    keyTakeaway: 'In NoSQL document databases, collections replace tables and nested JSON documents replace rows.',
    check: {
      solutionCode: 'db.customers.find()',
      evaluate: (run) => {
        if (!run.ok) return { passed: false, message: 'Fix the error above and try again.' };
        const docs = run.documents ?? [];
        if (docs.length === 5 && (docs[0] as Record<string, unknown>)?.name === 'Maya Patel') {
          return { passed: true, message: 'Passed — returned all 5 documents from customers.' };
        }
        return { passed: false, message: `Expected 5 customer documents, got ${docs.length}. Try db.customers.find().` };
      },
    },
  },
  {
    id: 'nosql-filtering',
    track: 'nosql',
    number: '02',
    chapter: 'Document Basics',
    chapterOrder: 1,
    title: 'Filtering & Operators',
    duration: '4 min',
    summary: 'Query nested fields with dot notation and compare values using $lt, $gt, $in, and $or.',
    concepts: [
      {
        heading: 'Pass a filter object to find()',
        body: 'Exact matches look like { genre: "Sci-Fi" }. For ranges or lists, wrap operators inside a nested object: { price: { $lt: 18 } } means price less than 18.',
      },
      {
        heading: 'Dot notation reaches inside nested objects',
        body: 'Because each book embeds an author object, wrap the path in quotes to filter on it: { "author.country": "USA" }.',
      },
    ],
    examples: [
      {
        label: 'Filter by nested author country',
        code: 'db.books.find({ "author.country": "USA" })',
        note: 'Quotes are required whenever a field name contains a dot.',
      },
      {
        label: 'Combine range and boolean rules',
        code: 'db.books.find({ inStock: true, price: { $lte: 15 } })',
        note: 'Multiple keys in one object act like SQL AND.',
      },
    ],
    challenge: 'Find all Sci-Fi books that are priced strictly under 17 (price: { $lt: 17 }).',
    starterCode: 'db.books.find({ })',
    hints: [
      'Include two rules in the filter object separated by a comma.',
      'Write: db.books.find({ genre: "Sci-Fi", price: { $lt: 17 } })',
    ],
    keyTakeaway: 'Query operators start with $ ($lt, $gte, $in, $or), and dot notation reads nested fields.',
    check: {
      solutionCode: 'db.books.find({ genre: "Sci-Fi", price: { $lt: 17 } })',
      evaluate: (run) => {
        if (!run.ok) return { passed: false, message: 'Fix the syntax error and check again.' };
        const titles = (run.documents ?? []).map((d) => String((d as Record<string, unknown>).title)).sort();
        const expected = ['Kindred', 'Stories of Your Life', 'The Left Hand of Darkness'];
        if (JSON.stringify(titles) === JSON.stringify(expected)) {
          return { passed: true, message: 'Passed — matched the 3 Sci-Fi books under $17.' };
        }
        return { passed: false, message: `Expected 3 Sci-Fi books under $17, got ${titles.length}. Check both genre and $lt: 17.` };
      },
    },
  },
  {
    id: 'nosql-project-sort',
    track: 'nosql',
    number: '03',
    chapter: 'Document Basics',
    chapterOrder: 1,
    title: 'Projections, Sort & Limit',
    duration: '4 min',
    summary: 'Shape returned fields with projections, sort documents, and take top-N results.',
    concepts: [
      {
        heading: 'Pick exact fields with a projection',
        body: 'The second argument to find(filter, projection) chooses which fields to return. Use 1 to include a field and 0 to hide _id if you do not need it.',
      },
      {
        heading: 'Chain sort() and limit()',
        body: 'Pass 1 for ascending and -1 for descending inside .sort({ price: -1 }). Chain .limit(3) to keep only the first 3 documents.',
      },
    ],
    examples: [
      {
        label: 'Only title and price',
        code: 'db.books.find({}, { title: 1, price: 1, _id: 0 })',
        note: 'Passing {} as the first argument means match every document.',
      },
      {
        label: 'Top 3 longest books',
        code: 'db.books.find({}, { title: 1, pages: 1, _id: 0 }).sort({ pages: -1 }).limit(3)',
        note: '-1 sorts largest to smallest (like SQL DESC).',
      },
    ],
    challenge: 'Return the 2 cheapest books showing only title and price (hide _id).',
    starterCode: 'db.books.find({}, { title: 1, price: 1, _id: 0 })',
    hints: [
      'Sort ascending by price using .sort({ price: 1 })',
      'Chain .limit(2) at the end.',
    ],
    keyTakeaway: 'Projections keep payloads small; sort(1 / -1) and limit(n) mirror SQL ORDER BY and LIMIT.',
    check: {
      solutionCode: 'db.books.find({}, { title: 1, price: 1, _id: 0 }).sort({ price: 1 }).limit(2)',
      evaluate: (run) => {
        const docs = (run.documents ?? []) as Record<string, unknown>[];
        if (
          run.ok &&
          docs.length === 2 &&
          docs[0].title === 'A Wizard of Earthsea' &&
          docs[1].title === 'Invisible Cities' &&
          !('_id' in docs[0])
        ) {
          return { passed: true, message: 'Passed — returned the 2 cheapest books with only title and price.' };
        }
        return { passed: false, message: 'Expected 2 documents sorted by price ascending with _id hidden.' };
      },
    },
  },
  {
    id: 'nosql-insert',
    track: 'nosql',
    number: '04',
    chapter: 'Writing Documents',
    chapterOrder: 2,
    title: 'Inserting Documents',
    duration: '3 min',
    summary: 'Add new documents with insertOne() and insertMany(), including custom nested fields.',
    concepts: [
      {
        heading: 'Automatic _id keys',
        body: 'Every document needs a unique _id. If you omit it, the database generates one automatically.',
      },
      {
        heading: 'Flexible schema',
        body: 'Unlike SQL tables where you must ALTER TABLE first, NoSQL documents can include extra fields (like rating or notes) right away.',
      },
    ],
    examples: [
      {
        label: 'Insert one customer',
        code: 'db.customers.insertOne({ name: "Devon Lee", city: "Denver", tier: "Member", favorites: ["Sci-Fi"] })',
        note: 'Returns { acknowledged: true, insertedId: ... }.',
      },
      {
        label: 'Insert multiple documents',
        code: 'db.customers.insertMany([{ name: "Ana Silva", city: "Miami" }, { name: "Leo Kim", city: "Boston" }])',
        note: 'insertMany accepts an array of documents.',
      },
    ],
    challenge: 'Insert a new book into books with title "Dune", genre "Sci-Fi", price 18.5, and inStock true. Then return db.books.find({ title: "Dune" }).',
    starterCode: 'db.books.insertOne({ title: "Dune", });\ndb.books.find({ title: "Dune" })',
    hints: [
      'Separate multiple statements with a semicolon ;',
      'db.books.insertOne({ title: "Dune", genre: "Sci-Fi", price: 18.5, inStock: true });\ndb.books.find({ title: "Dune" })',
    ],
    keyTakeaway: 'Use insertOne() or insertMany() to store new JSON documents with no upfront table migrations.',
    check: {
      solutionCode: 'db.books.insertOne({ title: "Dune", genre: "Sci-Fi", price: 18.5, inStock: true });\ndb.books.find({ title: "Dune" })',
      evaluate: (run) => {
        const docs = (run.documents ?? []) as Record<string, unknown>[];
        const dune = docs.find((d) => d.title === 'Dune' && d.genre === 'Sci-Fi' && d.price === 18.5 && d.inStock === true);
        if (run.ok && dune) return { passed: true, message: 'Passed — "Dune" was inserted and queried back cleanly.' };
        return { passed: false, message: 'Make sure you insert Dune with genre "Sci-Fi", price 18.5, inStock true, and finish with db.books.find({ title: "Dune" }).' };
      },
    },
  },
  {
    id: 'nosql-update',
    track: 'nosql',
    number: '05',
    chapter: 'Writing Documents',
    chapterOrder: 2,
    title: 'Updating & Array Operators',
    duration: '4 min',
    summary: 'Modify fields atomically using $set, $inc, $push, and $pull without overwriting the whole document.',
    concepts: [
      {
        heading: 'Use update operators instead of replacing',
        body: '$set changes specific fields, $inc adds/subtracts numbers, $push appends to an array, and $pull removes an item from an array — leaving every other field untouched.',
      },
    ],
    examples: [
      {
        label: 'Restock Norwegian Wood',
        code: 'db.books.updateOne({ title: "Norwegian Wood" }, { $set: { inStock: true } });\ndb.books.findOne({ title: "Norwegian Wood" })',
        note: 'Only inStock changes; author, tags, and price stay intact.',
      },
      {
        label: 'Add a tag to an array',
        code: 'db.books.updateOne({ title: "Kindred" }, { $push: { tags: "bestseller" } });\ndb.books.findOne({ title: "Kindred" })',
        note: '$push appends directly onto the embedded tags array.',
      },
    ],
    challenge: 'Update "Parable of the Sower" to set inStock to true and add "essential" to its tags array. Return db.books.findOne({ title: "Parable of the Sower" }).',
    starterCode: 'db.books.updateOne(\n  { title: "Parable of the Sower" },\n  { $set: { }, $push: { } }\n);\ndb.books.findOne({ title: "Parable of the Sower" })',
    hints: [
      'Use $set: { inStock: true } and $push: { tags: "essential" }',
      'Both operators can live inside the same update document.',
    ],
    keyTakeaway: 'Atomic update operators ($set, $inc, $push, $pull) let you update nested values cleanly.',
    check: {
      solutionCode: 'db.books.updateOne({ title: "Parable of the Sower" }, { $set: { inStock: true }, $push: { tags: "essential" } });\ndb.books.findOne({ title: "Parable of the Sower" })',
      evaluate: (run) => {
        const doc = (run.documents ?? [])[0] as Record<string, unknown> | undefined;
        if (run.ok && doc && doc.inStock === true && Array.isArray(doc.tags) && doc.tags.includes('essential')) {
          return { passed: true, message: 'Passed — inStock updated to true and "essential" pushed to tags.' };
        }
        return { passed: false, message: 'Ensure inStock is true and "essential" is inside the tags array.' };
      },
    },
  },
  {
    id: 'nosql-delete',
    track: 'nosql',
    number: '06',
    chapter: 'Writing Documents',
    chapterOrder: 2,
    title: 'Deleting Safely',
    duration: '3 min',
    summary: 'Remove matched documents with deleteOne() and deleteMany() while guarding against accidental wipes.',
    concepts: [
      {
        heading: 'Preview before deleting',
        body: 'Just like SQL DELETE, calling deleteMany({}) with an empty filter erases every document in the collection. Always run .find(filter) first to verify what matches.',
      },
    ],
    examples: [
      {
        label: 'Remove cancelled orders',
        code: 'db.orders.deleteMany({ status: "cancelled" });\ndb.orders.find({}, { _id: 1, customer: 1, status: 1 })',
        note: 'Order #106 is removed, leaving 5 active/completed orders.',
      },
    ],
    challenge: 'Delete all orders with status "cancelled", then return the remaining orders.',
    starterCode: 'db.orders.deleteMany({ });\ndb.orders.find()',
    hints: [
      'Filter by { status: "cancelled" } inside deleteMany.',
      'Follow with db.orders.find() to verify 5 orders remain.',
    ],
    keyTakeaway: 'Always verify your filter with find() before calling deleteOne() or deleteMany().',
    check: {
      solutionCode: 'db.orders.deleteMany({ status: "cancelled" });\ndb.orders.find()',
      evaluate: (run) => {
        const docs = (run.documents ?? []) as Record<string, unknown>[];
        if (run.ok && docs.length === 5 && docs.every((d) => d.status !== 'cancelled')) {
          return { passed: true, message: 'Passed — cancelled order removed and 5 orders remain.' };
        }
        return { passed: false, message: `Expected 5 non-cancelled orders remaining, got ${docs.length}.` };
      },
    },
  },
  {
    id: 'nosql-aggregate',
    track: 'nosql',
    number: '07',
    chapter: 'Aggregation & Modeling',
    chapterOrder: 3,
    title: 'Aggregation Pipelines',
    duration: '5 min',
    summary: 'Transform and summarize documents step by step with $match, $group, and $sort.',
    concepts: [
      {
        heading: 'Think like a conveyor belt',
        body: 'aggregate([...]) passes documents through an array of stages in order. $match filters (like WHERE), $group buckets and summarizes (like GROUP BY), and $sort ranks results (like ORDER BY).',
      },
    ],
    examples: [
      {
        label: 'Average price by genre',
        code: 'db.books.aggregate([\n  { $group: { _id: "$genre", count: { $sum: 1 }, avgPrice: { $avg: "$price" } } },\n  { $sort: { count: -1 } }\n])',
        note: 'Prefix field names with $ when reading their value inside a stage.',
      },
    ],
    challenge: 'Use db.orders.aggregate to filter to status "completed", then $group by "$city" to calculate totalRevenue ({ $sum: "$total" }).',
    starterCode: 'db.orders.aggregate([\n  { $match: { status: "completed" } },\n  { $group: { _id: "$city", totalRevenue: { $sum: "$total" } } }\n])',
    hints: [
      'Check that $match filters status: "completed" and $group sums "$total".',
      'Optionally add { $sort: { totalRevenue: -1 } } to rank highest first.',
    ],
    keyTakeaway: 'Aggregation pipelines express multi-step analytics clearly as an ordered array of stages.',
    check: {
      solutionCode: 'db.orders.aggregate([\n  { $match: { status: "completed" } },\n  { $group: { _id: "$city", totalRevenue: { $sum: "$total" } } },\n  { $sort: { totalRevenue: -1 } }\n])',
      evaluate: (run) => {
        const docs = (run.documents ?? []) as Record<string, unknown>[];
        const seattle = docs.find((d) => d._id === 'Seattle');
        if (run.ok && docs.length === 4 && seattle && Number(seattle.totalRevenue) === 53.5) {
          return { passed: true, message: 'Passed — calculated completed revenue for all 4 cities.' };
        }
        return { passed: false, message: 'Expected 4 city groups from completed orders (Seattle totalRevenue: 53.5).' };
      },
    },
  },
  {
    id: 'nosql-unwind',
    track: 'nosql',
    number: '08',
    chapter: 'Aggregation & Modeling',
    chapterOrder: 3,
    title: 'Embedded Arrays & $unwind',
    duration: '5 min',
    summary: 'Analyze nested line-item arrays inside orders using $unwind before grouping.',
    concepts: [
      {
        heading: 'Embedding vs referencing',
        body: 'Unlike SQL where order line items usually sit in a separate table, NoSQL often embeds an items array right inside each order document for fast single-read loading.',
      },
      {
        heading: 'Flatten arrays with $unwind',
        body: '$unwind creates one document per element inside an array field — turning an order with 2 items into 2 item documents so $group can count copies sold per genre.',
      },
    ],
    examples: [
      {
        label: 'Flatten tags across books',
        code: 'db.books.aggregate([\n  { $unwind: "$tags" },\n  { $group: { _id: "$tags", books: { $sum: 1 } } },\n  { $sort: { books: -1 } },\n  { $limit: 5 }\n])',
        note: 'One book with 3 tags produces 3 documents after $unwind.',
      },
    ],
    challenge: 'Count how many copies (qty) were sold per genre across completed orders using $match, $unwind "$items", and $group.',
    starterCode: 'db.orders.aggregate([\n  { $match: { status: "completed" } },\n  { $unwind: "$items" },\n  { $group: { _id: "$items.genre", copies: { $sum: "$items.qty" } } },\n  { $sort: { copies: -1 } }\n])',
    hints: [
      'Dot notation "$items.genre" reads the genre field from each unwound line item.',
      'Sum "$items.qty" to get total copies rather than just order-line count.',
    ],
    keyTakeaway: '$unwind lets you run full analytics directly on embedded arrays without extra JOINs.',
    check: {
      solutionCode: 'db.orders.aggregate([\n  { $match: { status: "completed" } },\n  { $unwind: "$items" },\n  { $group: { _id: "$items.genre", copies: { $sum: "$items.qty" } } },\n  { $sort: { copies: -1 } }\n])',
      evaluate: (run) => {
        const docs = (run.documents ?? []) as Record<string, unknown>[];
        const fiction = docs.find((d) => d._id === 'Fiction');
        if (run.ok && docs.length === 3 && fiction && Number(fiction.copies) === 5) {
          return { passed: true, message: 'Passed — unwound line items and summed copies per genre (Fiction: 5).' };
        }
        return { passed: false, message: 'Expected 3 genre totals with Fiction = 5 copies.' };
      },
    },
  },
];

export const NOSQL_REFERENCE: TrackReferenceItem[] = [
  {
    id: 'ns-find',
    track: 'nosql',
    category: 'Reading',
    title: 'find() & findOne()',
    syntax: 'db.books.find({ genre: "Sci-Fi" }, { title: 1, _id: 0 })',
    description: 'Read matching documents and optionally project only selected fields.',
    example: 'db.books.find({ genre: "Sci-Fi" }, { title: 1, price: 1, _id: 0 })',
  },
  {
    id: 'ns-ops',
    track: 'nosql',
    category: 'Filtering',
    title: 'Comparison Operators',
    syntax: '$eq, $ne, $gt, $gte, $lt, $lte, $in',
    description: 'Compare numeric ranges or match values inside an array.',
    example: 'db.books.find({ price: { $gte: 15, $lte: 17 } })',
  },
  {
    id: 'ns-dot',
    track: 'nosql',
    category: 'Filtering',
    title: 'Dot Notation',
    syntax: 'db.books.find({ "author.country": "Japan" })',
    description: 'Filter on fields nested inside embedded objects or arrays.',
    example: 'db.books.find({ "author.country": "Japan" })',
  },
  {
    id: 'ns-update',
    track: 'nosql',
    category: 'Writing',
    title: '$set, $inc, $push, $pull',
    syntax: 'db.col.updateOne(filter, { $set: { ... }, $push: { ... } })',
    description: 'Update specific fields, increment numbers, or edit embedded arrays.',
    example: 'db.books.updateOne({ title: "Kindred" }, { $push: { tags: "favorite" } });\ndb.books.findOne({ title: "Kindred" })',
  },
  {
    id: 'ns-agg',
    track: 'nosql',
    category: 'Aggregation',
    title: 'aggregate() Pipeline',
    syntax: 'db.orders.aggregate([{ $match: ... }, { $group: ... }, { $sort: ... }])',
    description: 'Pass documents through sequential filter, unwind, group, and sort stages.',
    example: 'db.books.aggregate([{ $group: { _id: "$genre", total: { $sum: 1 } } }, { $sort: { total: -1 } }])',
  },
];

export const NOSQL_VIZ_SCENARIOS: TrackVizScenario[] = [
  {
    id: 'nosql-pipeline',
    track: 'nosql',
    title: 'Embedded Order Pipeline',
    question: 'How does MongoDB turn nested order documents into total copies sold per genre?',
    code: `db.orders.aggregate([
  { $match: { status: "completed" } },
  { $unwind: "$items" },
  { $group: {
      _id: "$items.genre",
      copies: { $sum: "$items.qty" }
  }},
  { $sort: { copies: -1 } },
  { $limit: 2 }
])`,
    steps: [
      {
        label: 'Collection',
        sublabel: '6 docs',
        highlightLines: [1],
        explanation: 'All 6 order documents enter the pipeline. Each order holds an embedded array called items.',
        stateSummary: [
          { key: 'Documents', value: '6' },
          { key: 'Statuses', value: '4 completed, 1 pending, 1 cancelled' },
        ],
        outputPreview: '[ { _id: 101, status: "completed", items: [2] }, { _id: 102, ... }, ... ]',
      },
      {
        label: '$match',
        sublabel: '4 docs',
        highlightLines: [2],
        explanation: 'Similar to SQL WHERE, $match filters out the pending and cancelled orders before any heavy reshaping.',
        stateSummary: [
          { key: 'Documents', value: '4' },
          { key: 'Dropped', value: 'Orders 105 (pending), 106 (cancelled)' },
        ],
        outputPreview: 'Orders 101, 102, 103, 104 remain.',
      },
      {
        label: '$unwind',
        sublabel: '7 docs',
        highlightLines: [3],
        explanation: '$unwind flattens each items array so every line item becomes its own document flowing downstream.',
        stateSummary: [
          { key: 'Documents', value: '7' },
          { key: 'Expanded from', value: '4 orders with 2+2+1+2 items' },
        ],
        outputPreview: '[{ _id: 101, items: { genre: "Sci-Fi", qty: 1 } }, { _id: 101, items: { genre: "Fiction", qty: 2 } }, ...]',
      },
      {
        label: '$group',
        sublabel: '3 docs',
        highlightLines: [4, 5, 6, 7],
        explanation: '$group buckets documents by "$items.genre" and sums "$items.qty" inside each bucket.',
        stateSummary: [
          { key: 'Groups', value: '3' },
          { key: 'Totals', value: 'Fiction: 5, Sci-Fi: 3, Fantasy: 1' },
        ],
        outputPreview: '[{ _id: "Sci-Fi", copies: 3 }, { _id: "Fiction", copies: 5 }, { _id: "Fantasy", copies: 1 }]',
      },
      {
        label: '$sort',
        sublabel: '3 docs',
        highlightLines: [8],
        explanation: '$sort orders the grouped documents from highest copies (-1) to lowest.',
        stateSummary: [
          { key: 'Top group', value: 'Fiction (5)' },
          { key: 'Direction', value: 'Descending (-1)' },
        ],
        outputPreview: '[{ _id: "Fiction", copies: 5 }, { _id: "Sci-Fi", copies: 3 }, { _id: "Fantasy", copies: 1 }]',
      },
      {
        label: '$limit',
        sublabel: '2 docs',
        highlightLines: [9],
        explanation: 'Finally, $limit keeps only the top 2 genre documents and discards the rest.',
        stateSummary: [
          { key: 'Returned', value: '2 documents' },
          { key: 'Stage', value: 'Complete' },
        ],
        outputPreview: '[{ _id: "Fiction", copies: 5 }, { _id: "Sci-Fi", copies: 3 }]',
      },
    ],
  },
];
