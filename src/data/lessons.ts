export interface LessonExample {
  label: string;
  sql: string;
  note: string;
}

export interface LessonCheck {
  kind: 'query' | 'mutation';
  solutionSql: string;
  orderMatters?: boolean;
  /** For query checks, compare exact column alias names when true */
  checkColumnNames?: boolean;
  /** For mutation checks, query to inspect DB after learner runs SQL */
  verifySql?: string;
  expectedVerifyValue?: (result: { columns: string[]; values: (string | number | null)[][] }) => {
    passed: boolean;
    message: string;
  };
}

export interface Lesson {
  id: string;
  number: string;
  chapter: string;
  chapterOrder: number;
  title: string;
  duration: string;
  summary: string;
  concepts: {
    heading: string;
    body: string;
  }[];
  examples: LessonExample[];
  challenge: string;
  starterSql: string;
  hints: string[];
  check: LessonCheck;
  keyTakeaway: string;
}

export const LESSONS: Lesson[] = [
  {
    id: 'first-query',
    number: '01',
    chapter: 'Reading Data',
    chapterOrder: 1,
    title: 'Your First Query',
    duration: '3 min',
    summary: 'Learn what a relational table is and fetch rows with SELECT and FROM.',
    concepts: [
      {
        heading: 'Tables hold rows and columns',
        body: 'Think of a SQL database as a folder of clean spreadsheets called tables. Each column describes one attribute (like title or price), and each row is one record (a single book).',
      },
      {
        heading: 'SELECT asks, FROM names the table',
        body: 'Every read query starts with SELECT (what columns you want) and FROM (which table to read). The asterisk * is a shortcut meaning "every column". End statements with a semicolon ; as good habit.',
      },
    ],
    examples: [
      {
        label: 'Read all books',
        sql: 'SELECT * FROM books;',
        note: 'Returns all 12 rows and all 8 columns from the books table.',
      },
      {
        label: 'Read all customers',
        sql: 'SELECT * FROM customers;',
        note: 'Notice SQL keywords are uppercase by convention, though SQLite accepts lowercase too.',
      },
    ],
    challenge: 'Return every column and every row from the authors table.',
    starterSql: 'SELECT * FROM ',
    hints: [
      'Replace the end of the query with the table name: authors.',
      'Full pattern: SELECT * FROM authors;',
    ],
    check: {
      kind: 'query',
      solutionSql: 'SELECT * FROM authors;',
    },
    keyTakeaway: 'Use SELECT * FROM table_name; to inspect a table for the first time.',
  },
  {
    id: 'picking-columns',
    number: '02',
    chapter: 'Reading Data',
    chapterOrder: 1,
    title: 'Picking Columns',
    duration: '3 min',
    summary: 'Request only the columns you need and rename them clearly with AS.',
    concepts: [
      {
        heading: 'List exact column names',
        body: 'Real tables can have dozens of columns. Instead of SELECT *, separate the exact column names you want with commas. Your result grid will only include those columns, in the order you listed them.',
      },
      {
        heading: 'Rename headers with AS',
        body: 'Use AS to give a column a friendlier label (called an alias) in the output. This only changes the result display — it never alters the stored table.',
      },
    ],
    examples: [
      {
        label: 'Two columns only',
        sql: 'SELECT name, city\nFROM customers;',
        note: 'Separating lines makes queries much easier to read as they grow.',
      },
      {
        label: 'Rename with AS',
        sql: 'SELECT title, published_year AS year\nFROM books;',
        note: 'The second column header displays as year instead of published_year.',
      },
    ],
    challenge: 'Select only title and price from the books table, and rename price to cost using AS.',
    starterSql: 'SELECT \nFROM books;',
    hints: [
      'List the two columns separated by a comma: title, price AS cost',
      'Check spelling carefully — both title and cost should be the output column names.',
    ],
    check: {
      kind: 'query',
      solutionSql: 'SELECT title, price AS cost FROM books;',
      checkColumnNames: true,
    },
    keyTakeaway: 'Selecting specific columns makes queries faster and output easier to read.',
  },
  {
    id: 'filtering-where',
    number: '03',
    chapter: 'Reading Data',
    chapterOrder: 1,
    title: 'Filtering with WHERE',
    duration: '4 min',
    summary: 'Keep only the rows that match conditions using WHERE, AND, OR, and LIKE.',
    concepts: [
      {
        heading: 'Filter rows by rule',
        body: 'WHERE checks each row and keeps only rows where the condition is true. You can compare numbers with =, !=, <, <=, >, and >=. Always wrap text values in single quotes, like \'Sci-Fi\'.',
      },
      {
        heading: 'Combine conditions',
        body: 'Use AND when both rules must hold, and OR when either rule is enough. For partial text matches use LIKE with % (e.g. title LIKE \'%Dark%\'). In SQLite, booleans are stored as 1 (true) and 0 (false).',
      },
    ],
    examples: [
      {
        label: 'Match a text value',
        sql: "SELECT title, price\nFROM books\nWHERE genre = 'Sci-Fi';",
        note: 'Single quotes are standard SQL for text strings.',
      },
      {
        label: 'Multiple rules',
        sql: "SELECT name, city, tier\nFROM customers\nWHERE city = 'Portland' AND tier = 'Plus';",
        note: 'Both conditions must be true for a row to appear.',
      },
    ],
    challenge: 'Find the title and price of all books priced strictly under 18 (price < 18) that are currently in stock (in_stock = 1).',
    starterSql: 'SELECT title, price\nFROM books\nWHERE ',
    hints: [
      'Combine two conditions with AND.',
      'Write: WHERE price < 18 AND in_stock = 1;',
    ],
    check: {
      kind: 'query',
      solutionSql: 'SELECT title, price FROM books WHERE price < 18 AND in_stock = 1;',
    },
    keyTakeaway: 'WHERE filters individual rows before they are returned or summarized.',
  },
  {
    id: 'sorting-limiting',
    number: '04',
    chapter: 'Reading Data',
    chapterOrder: 1,
    title: 'Sorting & Limiting',
    duration: '3 min',
    summary: 'Control row order with ORDER BY, trim results with LIMIT, and deduplicate with DISTINCT.',
    concepts: [
      {
        heading: 'Order results deliberately',
        body: 'Without ORDER BY, databases make no promise about row order. Use ASC for smallest-to-largest (the default) and DESC for largest-to-smallest.',
      },
      {
        heading: 'Top-N with LIMIT',
        body: 'Pair ORDER BY with LIMIT n to grab just the top n rows — for instance, the 3 newest books or 5 highest orders. Use SELECT DISTINCT to remove duplicate values.',
      },
    ],
    examples: [
      {
        label: 'Top 4 cheapest books',
        sql: 'SELECT title, price\nFROM books\nORDER BY price ASC\nLIMIT 4;',
        note: 'ORDER BY always comes before LIMIT.',
      },
      {
        label: 'Unique genres',
        sql: 'SELECT DISTINCT genre\nFROM books\nORDER BY genre;',
        note: 'DISTINCT collapses repeated values down to one row each.',
      },
    ],
    challenge: 'List the 3 longest books (highest pages first). Return title and pages.',
    starterSql: 'SELECT title, pages\nFROM books\n',
    hints: [
      'Sort by pages from largest to smallest using DESC.',
      'Add LIMIT 3 at the very end.',
    ],
    check: {
      kind: 'query',
      solutionSql: 'SELECT title, pages FROM books ORDER BY pages DESC LIMIT 3;',
      orderMatters: true,
    },
    keyTakeaway: 'ORDER BY sorts the final output, and LIMIT keeps only the first N rows.',
  },
  {
    id: 'aggregates',
    number: '05',
    chapter: 'Summarizing & Grouping',
    chapterOrder: 2,
    title: 'Aggregates',
    duration: '4 min',
    summary: 'Collapse many rows into a single summary with COUNT, SUM, AVG, MIN, and MAX.',
    concepts: [
      {
        heading: 'Summary math across rows',
        body: 'Aggregate functions scan a column across matching rows and return one value: COUNT(*) counts rows, SUM adds numbers, AVG finds the mean, and MIN/MAX grab the extremes.',
      },
      {
        heading: 'Rounding decimal output',
        body: 'AVG often produces long decimals. Wrap it in ROUND(value, 2) to display two crisp decimal places.',
      },
    ],
    examples: [
      {
        label: 'Count in-stock books',
        sql: 'SELECT COUNT(*) AS available_count\nFROM books\nWHERE in_stock = 1;',
        note: 'WHERE runs first, so COUNT only counts the filtered rows.',
      },
      {
        label: 'Min and max price',
        sql: 'SELECT MIN(price) AS lowest, MAX(price) AS highest\nFROM books;',
        note: 'You can compute multiple aggregates in a single SELECT.',
      },
    ],
    challenge: 'Return the total number of books (as total_books) and the average price rounded to 2 decimals (as avg_price).',
    starterSql: 'SELECT \nFROM books;',
    hints: [
      'Use COUNT(*) AS total_books for the count.',
      'Use ROUND(AVG(price), 2) AS avg_price for the average price.',
    ],
    check: {
      kind: 'query',
      solutionSql: 'SELECT COUNT(*) AS total_books, ROUND(AVG(price), 2) AS avg_price FROM books;',
      checkColumnNames: true,
    },
    keyTakeaway: 'Aggregates turn a whole table (or filtered slice) into concise summary metrics.',
  },
  {
    id: 'group-by',
    number: '06',
    chapter: 'Summarizing & Grouping',
    chapterOrder: 2,
    title: 'Grouping Rows',
    duration: '4 min',
    summary: 'Bucket rows by category using GROUP BY to summarize each group separately.',
    concepts: [
      {
        heading: 'One summary row per bucket',
        body: 'GROUP BY splits the table into buckets sharing the same value (for example, all Sci-Fi books together, all Fiction books together), then runs aggregates on each bucket individually.',
      },
      {
        heading: 'The golden rule of GROUP BY',
        body: 'Every column in your SELECT list must either be listed in GROUP BY or wrapped inside an aggregate function like COUNT(), SUM(), or AVG().',
      },
    ],
    examples: [
      {
        label: 'Customers per city',
        sql: 'SELECT city, COUNT(*) AS customer_count\nFROM customers\nGROUP BY city\nORDER BY customer_count DESC;',
        note: 'You can sort directly by an aggregate alias.',
      },
      {
        label: 'Average pages per genre',
        sql: 'SELECT genre, ROUND(AVG(pages), 0) AS avg_pages\nFROM books\nGROUP BY genre;',
        note: 'One row comes back for each unique genre.',
      },
    ],
    challenge: 'Count how many books belong to each genre. Return genre and book_count.',
    starterSql: 'SELECT genre, COUNT(*) AS book_count\nFROM books\n',
    hints: [
      'Add GROUP BY genre after FROM books.',
      'Check that your column alias is book_count.',
    ],
    check: {
      kind: 'query',
      solutionSql: 'SELECT genre, COUNT(*) AS book_count FROM books GROUP BY genre;',
      checkColumnNames: true,
    },
    keyTakeaway: 'GROUP BY lets you compute aggregates separately for every category.',
  },
  {
    id: 'having',
    number: '07',
    chapter: 'Summarizing & Grouping',
    chapterOrder: 2,
    title: 'Filtering Groups with HAVING',
    duration: '4 min',
    summary: 'Understand why WHERE filters rows while HAVING filters finished groups.',
    concepts: [
      {
        heading: 'WHERE vs HAVING',
        body: 'SQL runs WHERE before grouping, so WHERE cannot see aggregates like COUNT(*). To filter after grouping — for example, "only keep genres with at least 3 books" — use HAVING right after GROUP BY.',
      },
      {
        heading: 'Combining both in one query',
        body: 'You can filter rows with WHERE first, group the survivors with GROUP BY, and finally filter those groups with HAVING.',
      },
    ],
    examples: [
      {
        label: 'Cities with 2+ customers',
        sql: 'SELECT city, COUNT(*) AS people\nFROM customers\nGROUP BY city\nHAVING COUNT(*) >= 2;',
        note: 'Single-customer cities like Chicago and Austin are removed after grouping.',
      },
      {
        label: 'In-stock genres with avg > 15',
        sql: 'SELECT genre, ROUND(AVG(price), 2) AS avg_price\nFROM books\nWHERE in_stock = 1\nGROUP BY genre\nHAVING AVG(price) > 15;',
        note: 'WHERE removes out-of-stock books first; HAVING filters the resulting genre averages.',
      },
    ],
    challenge: 'Find every genre that has more than 2 books. Return genre and book_count.',
    starterSql: 'SELECT genre, COUNT(*) AS book_count\nFROM books\nGROUP BY genre\n',
    hints: [
      'Use HAVING after GROUP BY genre.',
      'Add: HAVING COUNT(*) > 2;',
    ],
    check: {
      kind: 'query',
      solutionSql: 'SELECT genre, COUNT(*) AS book_count FROM books GROUP BY genre HAVING COUNT(*) > 2;',
      checkColumnNames: true,
    },
    keyTakeaway: 'WHERE filters individual rows before grouping; HAVING filters groups after aggregation.',
  },
  {
    id: 'inner-join',
    number: '08',
    chapter: 'Connecting Tables',
    chapterOrder: 3,
    title: 'INNER JOIN',
    duration: '5 min',
    summary: 'Connect related tables using foreign keys and table aliases.',
    concepts: [
      {
        heading: 'Why data lives in separate tables',
        body: 'Instead of repeating an author\'s name, country, and birth year on every book row, books stores a lightweight reference called author_id (a foreign key) pointing to authors.id (the primary key).',
      },
      {
        heading: 'Stitch rows back together with ON',
        body: 'INNER JOIN combines rows from two tables wherever the ON condition matches. Give tables short aliases (like b for books and a for authors) so column names stay clear and unambiguous.',
      },
    ],
    examples: [
      {
        label: 'Books with author countries',
        sql: 'SELECT b.title, a.name AS author, a.country\nFROM books AS b\nINNER JOIN authors AS a ON b.author_id = a.id;',
        note: 'Without ON, SQL would pair every book with every author.',
      },
      {
        label: 'Orders with customer names',
        sql: 'SELECT o.id, c.name, o.quantity, o.status\nFROM orders o\nINNER JOIN customers c ON o.customer_id = c.id;',
        note: 'The AS keyword for table aliases is optional in SQL.',
      },
    ],
    challenge: 'Join books and authors to return each book\'s title and its author\'s name.',
    starterSql: 'SELECT b.title, a.name\nFROM books b\nINNER JOIN authors a ON ',
    hints: [
      'Match the foreign key on books to the primary key on authors.',
      'Complete the ON clause with: b.author_id = a.id;',
    ],
    check: {
      kind: 'query',
      solutionSql: 'SELECT b.title, a.name FROM books b INNER JOIN authors a ON b.author_id = a.id;',
    },
    keyTakeaway: 'INNER JOIN keeps only rows that have a matching key in both tables.',
  },
  {
    id: 'left-join',
    number: '09',
    chapter: 'Connecting Tables',
    chapterOrder: 3,
    title: 'LEFT JOIN & NULLs',
    duration: '5 min',
    summary: 'Keep unmatched rows with LEFT JOIN and spot missing relationships using IS NULL.',
    concepts: [
      {
        heading: 'Keeping every row on the left',
        body: 'INNER JOIN drops customers who have never placed an order. LEFT JOIN keeps every row from the left (first) table and fills any unmatched columns from the right table with NULL (meaning "no value").',
      },
      {
        heading: 'Testing for NULL',
        body: 'NULL is not zero or an empty string — it means unknown or absent. You cannot write = NULL; always check with IS NULL or IS NOT NULL.',
      },
    ],
    examples: [
      {
        label: 'All customers and order IDs',
        sql: 'SELECT c.name, o.id AS order_id\nFROM customers c\nLEFT JOIN orders o ON c.id = o.customer_id;',
        note: 'Scroll down to notice Chloe Martin and Samira Haddad have NULL order_id.',
      },
      {
        label: 'Customers with order counts',
        sql: 'SELECT c.name, COUNT(o.id) AS orders\nFROM customers c\nLEFT JOIN orders o ON c.id = o.customer_id\nGROUP BY c.id, c.name;',
        note: 'COUNT(o.id) ignores NULLs, so unmatched customers cleanly show 0.',
      },
    ],
    challenge: 'Find the name of every customer who has never placed an order.',
    starterSql: 'SELECT c.name\nFROM customers c\nLEFT JOIN orders o ON c.id = o.customer_id\nWHERE ',
    hints: [
      'If a customer has no order, every column from orders will be NULL.',
      'Add: WHERE o.id IS NULL;',
    ],
    check: {
      kind: 'query',
      solutionSql: 'SELECT c.name FROM customers c LEFT JOIN orders o ON c.id = o.customer_id WHERE o.id IS NULL;',
    },
    keyTakeaway: 'LEFT JOIN + WHERE right_table.id IS NULL is the classic pattern for finding missing matches.',
  },
  {
    id: 'multi-table-reports',
    number: '10',
    chapter: 'Connecting Tables',
    chapterOrder: 3,
    title: 'Multi-Table Reports',
    duration: '5 min',
    summary: 'Chain multiple joins with filtering, grouping, and sorting to answer real questions.',
    concepts: [
      {
        heading: 'Chaining joins together',
        body: 'You can add as many JOIN clauses as needed. The orders table acts as a bridge connecting customers and books, letting you calculate real revenue per customer, genre, or author.',
      },
      {
        heading: 'Calculate row totals inside SUM',
        body: 'Expressions like b.price * o.quantity compute each order\'s dollar value before SUM(...) totals it for the customer. Wrap with ROUND(..., 2) for clean currency formatting.',
      },
    ],
    examples: [
      {
        label: 'Full order ledger',
        sql: "SELECT c.name AS customer, b.title, o.quantity, ROUND(b.price * o.quantity, 2) AS total\nFROM orders o\nJOIN customers c ON o.customer_id = c.id\nJOIN books b ON o.book_id = b.id\nWHERE o.status = 'completed'\nLIMIT 6;",
        note: 'Note that JOIN by itself is shorthand for INNER JOIN.',
      },
    ],
    challenge: 'Return each customer\'s name and their total_spent (rounded to 2 decimals) for completed orders only, ordered from highest to lowest total_spent.',
    starterSql: "SELECT c.name, ROUND(SUM(b.price * o.quantity), 2) AS total_spent\nFROM orders o\nJOIN customers c ON o.customer_id = c.id\nJOIN books b ON o.book_id = b.id\n",
    hints: [
      "Filter first with WHERE o.status = 'completed'",
      'Group by c.id, c.name, then sort with ORDER BY total_spent DESC;',
    ],
    check: {
      kind: 'query',
      solutionSql: "SELECT c.name, ROUND(SUM(b.price * o.quantity), 2) AS total_spent FROM orders o JOIN customers c ON o.customer_id = c.id JOIN books b ON o.book_id = b.id WHERE o.status = 'completed' GROUP BY c.id, c.name ORDER BY total_spent DESC;",
      orderMatters: true,
      checkColumnNames: true,
    },
    keyTakeaway: 'Real analytical SQL is simply combining small, familiar clauses in sequence.',
  },
  {
    id: 'subqueries-case',
    number: '11',
    chapter: 'Transforming & Creating',
    chapterOrder: 4,
    title: 'Subqueries & CASE',
    duration: '5 min',
    summary: 'Nest one query inside another and label values conditionally with CASE WHEN.',
    concepts: [
      {
        heading: 'Subqueries answer a question inside a question',
        body: 'Sometimes you need a computed value before filtering — like "books pricier than average". Put the inner SELECT in parentheses so SQL computes it first and plugs the result into the outer query.',
      },
      {
        heading: 'Conditional logic with CASE',
        body: 'CASE WHEN condition THEN label ELSE fallback END works like an if/else expression inside SELECT, great for bucketing prices or statuses into readable tiers.',
      },
    ],
    examples: [
      {
        label: 'Label price brackets',
        sql: "SELECT title, price,\n  CASE\n    WHEN price < 15 THEN 'Value'\n    WHEN price < 18 THEN 'Standard'\n    ELSE 'Premium'\n  END AS price_band\nFROM books\nORDER BY price;",
        note: 'CASE checks conditions top to bottom and stops at the first match.',
      },
      {
        label: 'Orders above avg quantity',
        sql: 'SELECT id, quantity\nFROM orders\nWHERE quantity > (SELECT AVG(quantity) FROM orders);',
        note: 'The inner query runs once and produces a single average number.',
      },
    ],
    challenge: 'List the title and price of every book whose price is strictly greater than the average price of all books.',
    starterSql: 'SELECT title, price\nFROM books\nWHERE price > (\n  SELECT \n);',
    hints: [
      'The inner query only needs one value: AVG(price) FROM books.',
      'Write: WHERE price > (SELECT AVG(price) FROM books);',
    ],
    check: {
      kind: 'query',
      solutionSql: 'SELECT title, price FROM books WHERE price > (SELECT AVG(price) FROM books);',
    },
    keyTakeaway: 'Subqueries remove the need to hardcode numbers you can compute dynamically.',
  },
  {
    id: 'create-insert-update',
    number: '12',
    chapter: 'Transforming & Creating',
    chapterOrder: 4,
    title: 'CREATE, INSERT & UPDATE',
    duration: '5 min',
    summary: 'Create new tables, insert records, and update rows safely inside the database.',
    concepts: [
      {
        heading: 'Changing data, not just reading it',
        body: 'So far every query has only read data. SQL can also create schema (CREATE TABLE), add new rows (INSERT INTO), modify existing rows (UPDATE ... SET), and remove rows (DELETE FROM).',
      },
      {
        heading: 'Always include WHERE on UPDATE & DELETE',
        body: 'Running UPDATE books SET price = 10; without a WHERE clause overwrites every single row in the table. Always double-check your WHERE clause before changing or deleting rows.',
      },
    ],
    examples: [
      {
        label: 'Insert a new customer',
        sql: "INSERT INTO customers (id, name, email, city, joined_year, tier)\nVALUES (9, 'Devon Brooks', 'devon@example.com', 'Denver', 2026, 'Member');",
        note: 'Column names inside parentheses match the VALUES list position by position.',
      },
      {
        label: 'Create a reading list table',
        sql: "CREATE TABLE reading_list (\n  id INTEGER PRIMARY KEY,\n  title TEXT NOT NULL,\n  finished INTEGER DEFAULT 0\n);",
        note: 'Your changes stay safely inside this browser session and can be reset anytime.',
      },
    ],
    challenge: 'Insert a new book into the books table with id = 13, title = \'Dune\', author_id = 1, genre = \'Sci-Fi\', price = 18.50, pages = 412, published_year = 1965, in_stock = 1.',
    starterSql: "INSERT INTO books (id, title, author_id, genre, price, pages, published_year, in_stock)\nVALUES (13, 'Dune', );",
    hints: [
      'Supply all 8 values in the exact column order listed after books (...).',
      "VALUES (13, 'Dune', 1, 'Sci-Fi', 18.50, 412, 1965, 1);",
    ],
    check: {
      kind: 'mutation',
      solutionSql: "INSERT INTO books (id, title, author_id, genre, price, pages, published_year, in_stock) VALUES (13, 'Dune', 1, 'Sci-Fi', 18.50, 412, 1965, 1);",
      verifySql: "SELECT id, title, genre, price, pages, published_year, in_stock FROM books WHERE id = 13;",
      expectedVerifyValue: (res) => {
        if (res.values.length === 0) {
          return {
            passed: false,
            message: 'No book with id = 13 was found in books. Make sure your INSERT statement ran without errors.',
          };
        }
        const [id, title, genre, price, pages, year, inStock] = res.values[0];
        if (
          Number(id) === 13 &&
          String(title) === 'Dune' &&
          String(genre) === 'Sci-Fi' &&
          Math.abs(Number(price) - 18.5) < 0.01 &&
          Number(pages) === 412 &&
          Number(year) === 1965 &&
          Number(inStock) === 1
        ) {
          return {
            passed: true,
            message: "Book #13 'Dune' was added cleanly to the books table.",
          };
        }
        return {
          passed: false,
          message: "Row 13 exists, but one of its column values doesn't match the prompt (check title, genre, price 18.50, pages 412, year 1965, in_stock 1).",
        };
      },
    },
    keyTakeaway: 'INSERT, UPDATE, and DELETE let you build and maintain data — always guard UPDATE and DELETE with WHERE.',
  },
];

export const CHAPTERS = Array.from(
  new Map(LESSONS.map((l) => [l.chapter, { title: l.chapter, order: l.chapterOrder }])).values()
).sort((a, b) => a.order - b.order);
