export interface ExecutionStep {
  phase: 'FROM' | 'JOIN' | 'WHERE' | 'GROUP BY' | 'HAVING' | 'SELECT' | 'ORDER BY' | 'LIMIT';
  clauseSnippet: string;
  explanation: string;
  /** Runnable SQLite query that produces the real intermediate table at this exact phase */
  previewSql: string;
  /** Optional highlight hint for columns created or filtered */
  focusNote: string;
}

export interface VisualizerScenario {
  id: string;
  title: string;
  question: string;
  fullSql: string;
  steps: ExecutionStep[];
}

export const VISUALIZER_SCENARIOS: VisualizerScenario[] = [
  {
    id: 'revenue-by-genre',
    title: 'Revenue by Genre',
    question: 'Which genres generated at least $40 in completed book sales?',
    fullSql: `SELECT b.genre,
       SUM(o.quantity) AS copies_sold,
       ROUND(SUM(b.price * o.quantity), 2) AS revenue
FROM orders o
JOIN books b ON o.book_id = b.id
WHERE o.status = 'completed'
GROUP BY b.genre
HAVING SUM(b.price * o.quantity) >= 40
ORDER BY revenue DESC
LIMIT 2;`,
    steps: [
      {
        phase: 'FROM',
        clauseSnippet: 'FROM orders o',
        explanation: 'SQL starts by loading the base table named in FROM. Every row in orders enters the pipeline.',
        previewSql: 'SELECT * FROM orders;',
        focusNote: 'All 15 order rows enter with no filtering yet.',
      },
      {
        phase: 'JOIN',
        clauseSnippet: 'JOIN books b ON o.book_id = b.id',
        explanation: 'Next, SQL attaches matching columns from books so each order row now knows its genre and price.',
        previewSql: 'SELECT o.id, o.quantity, o.status, b.title, b.genre, b.price FROM orders o JOIN books b ON o.book_id = b.id;',
        focusNote: 'Still 15 rows, now wider with book details attached.',
      },
      {
        phase: 'WHERE',
        clauseSnippet: "WHERE o.status = 'completed'",
        explanation: 'WHERE inspects each row individually and discards pending and cancelled orders before any math happens.',
        previewSql: "SELECT o.id, o.quantity, o.status, b.title, b.genre, b.price FROM orders o JOIN books b ON o.book_id = b.id WHERE o.status = 'completed';",
        focusNote: '15 rows drop to 11 — pending and cancelled orders are removed early.',
      },
      {
        phase: 'GROUP BY',
        clauseSnippet: 'GROUP BY b.genre',
        explanation: 'Surviving rows are collapsed into one bucket per genre so SUM can total copies and revenue per category.',
        previewSql: "SELECT b.genre, COUNT(*) AS order_rows, SUM(o.quantity) AS copies_sold, ROUND(SUM(b.price * o.quantity), 2) AS revenue FROM orders o JOIN books b ON o.book_id = b.id WHERE o.status = 'completed' GROUP BY b.genre;",
        focusNote: '11 order rows collapse into 4 genre buckets.',
      },
      {
        phase: 'HAVING',
        clauseSnippet: 'HAVING SUM(b.price * o.quantity) >= 40',
        explanation: 'Unlike WHERE, HAVING filters finished groups using their aggregated totals. Genres under $40 are dropped.',
        previewSql: "SELECT b.genre, COUNT(*) AS order_rows, SUM(o.quantity) AS copies_sold, ROUND(SUM(b.price * o.quantity), 2) AS revenue FROM orders o JOIN books b ON o.book_id = b.id WHERE o.status = 'completed' GROUP BY b.genre HAVING SUM(b.price * o.quantity) >= 40;",
        focusNote: 'Fantasy drops below $40, leaving 3 genres.',
      },
      {
        phase: 'SELECT',
        clauseSnippet: 'SELECT b.genre, SUM(o.quantity) AS copies_sold, ROUND(..., 2) AS revenue',
        explanation: 'Only now does SQL pick the exact columns and aliases requested in your SELECT line.',
        previewSql: "SELECT b.genre, SUM(o.quantity) AS copies_sold, ROUND(SUM(b.price * o.quantity), 2) AS revenue FROM orders o JOIN books b ON o.book_id = b.id WHERE o.status = 'completed' GROUP BY b.genre HAVING SUM(b.price * o.quantity) >= 40;",
        focusNote: 'Helper column order_rows is dropped from output.',
      },
      {
        phase: 'ORDER BY',
        clauseSnippet: 'ORDER BY revenue DESC',
        explanation: 'SQL sorts the surviving output rows by revenue from highest to lowest.',
        previewSql: "SELECT b.genre, SUM(o.quantity) AS copies_sold, ROUND(SUM(b.price * o.quantity), 2) AS revenue FROM orders o JOIN books b ON o.book_id = b.id WHERE o.status = 'completed' GROUP BY b.genre HAVING SUM(b.price * o.quantity) >= 40 ORDER BY revenue DESC;",
        focusNote: 'The highest-earning genre moves to the top row.',
      },
      {
        phase: 'LIMIT',
        clauseSnippet: 'LIMIT 2',
        explanation: 'Finally, LIMIT slices the sorted result to return only the top 2 rows.',
        previewSql: "SELECT b.genre, SUM(o.quantity) AS copies_sold, ROUND(SUM(b.price * o.quantity), 2) AS revenue FROM orders o JOIN books b ON o.book_id = b.id WHERE o.status = 'completed' GROUP BY b.genre HAVING SUM(b.price * o.quantity) >= 40 ORDER BY revenue DESC LIMIT 2;",
        focusNote: '3 rows trimmed to the top 2 — final table returned.',
      },
    ],
  },
  {
    id: 'loyal-customers',
    title: 'Active Customers',
    question: 'Which customers have completed at least 2 orders, ranked by spend?',
    fullSql: `SELECT c.name,
       COUNT(o.id) AS completed_orders,
       ROUND(SUM(b.price * o.quantity), 2) AS total_spent
FROM customers c
JOIN orders o ON c.id = o.customer_id
JOIN books b ON o.book_id = b.id
WHERE o.status = 'completed'
GROUP BY c.id, c.name
HAVING COUNT(o.id) >= 2
ORDER BY total_spent DESC;`,
    steps: [
      {
        phase: 'FROM',
        clauseSnippet: 'FROM customers c',
        explanation: 'Start with every registered reader in the customers table.',
        previewSql: 'SELECT id, name, city, tier FROM customers;',
        focusNote: 'All 8 customer rows enter the pipeline.',
      },
      {
        phase: 'JOIN',
        clauseSnippet: 'JOIN orders o ... JOIN books b ...',
        explanation: 'INNER JOIN matches customers to their orders and book prices. Customers with zero orders disappear here.',
        previewSql: 'SELECT c.name, o.id AS order_id, b.title, o.quantity, b.price, o.status FROM customers c JOIN orders o ON c.id = o.customer_id JOIN books b ON o.book_id = b.id;',
        focusNote: '8 customers expand into 15 order-level rows (Chloe & Samira excluded).',
      },
      {
        phase: 'WHERE',
        clauseSnippet: "WHERE o.status = 'completed'",
        explanation: 'Filter out pending and cancelled orders before counting or summing.',
        previewSql: "SELECT c.name, o.id AS order_id, b.title, o.quantity, b.price, o.status FROM customers c JOIN orders o ON c.id = o.customer_id JOIN books b ON o.book_id = b.id WHERE o.status = 'completed';",
        focusNote: 'Only completed purchases continue to grouping.',
      },
      {
        phase: 'GROUP BY',
        clauseSnippet: 'GROUP BY c.id, c.name',
        explanation: 'Combine all completed orders belonging to the same customer into one row.',
        previewSql: "SELECT c.name, c.city, COUNT(o.id) AS completed_orders, ROUND(SUM(b.price * o.quantity), 2) AS total_spent FROM customers c JOIN orders o ON c.id = o.customer_id JOIN books b ON o.book_id = b.id WHERE o.status = 'completed' GROUP BY c.id, c.name;",
        focusNote: 'One summary row per customer with at least 1 completed order.',
      },
      {
        phase: 'HAVING',
        clauseSnippet: 'HAVING COUNT(o.id) >= 2',
        explanation: 'Keep only repeat customers with 2 or more completed orders.',
        previewSql: "SELECT c.name, c.city, COUNT(o.id) AS completed_orders, ROUND(SUM(b.price * o.quantity), 2) AS total_spent FROM customers c JOIN orders o ON c.id = o.customer_id JOIN books b ON o.book_id = b.id WHERE o.status = 'completed' GROUP BY c.id, c.name HAVING COUNT(o.id) >= 2;",
        focusNote: 'One-time buyers drop off after group filtering.',
      },
      {
        phase: 'SELECT',
        clauseSnippet: 'SELECT c.name, completed_orders, total_spent',
        explanation: 'Project just the three columns requested in the final report.',
        previewSql: "SELECT c.name, COUNT(o.id) AS completed_orders, ROUND(SUM(b.price * o.quantity), 2) AS total_spent FROM customers c JOIN orders o ON c.id = o.customer_id JOIN books b ON o.book_id = b.id WHERE o.status = 'completed' GROUP BY c.id, c.name HAVING COUNT(o.id) >= 2;",
        focusNote: 'Extra working columns are trimmed away.',
      },
      {
        phase: 'ORDER BY',
        clauseSnippet: 'ORDER BY total_spent DESC',
        explanation: 'Sort customers by lifetime spend from highest to lowest.',
        previewSql: "SELECT c.name, COUNT(o.id) AS completed_orders, ROUND(SUM(b.price * o.quantity), 2) AS total_spent FROM customers c JOIN orders o ON c.id = o.customer_id JOIN books b ON o.book_id = b.id WHERE o.status = 'completed' GROUP BY c.id, c.name HAVING COUNT(o.id) >= 2 ORDER BY total_spent DESC;",
        focusNote: 'Execution complete — loyal customers ranked by spend.',
      },
    ],
  },
  {
    id: 'classic-books',
    title: 'In-Stock Classics',
    question: 'What are the 3 longest in-stock books published before 2005?',
    fullSql: `SELECT b.title,
       a.name AS author,
       b.pages,
       b.published_year
FROM books b
JOIN authors a ON b.author_id = a.id
WHERE b.in_stock = 1 AND b.published_year < 2005
ORDER BY b.pages DESC
LIMIT 3;`,
    steps: [
      {
        phase: 'FROM',
        clauseSnippet: 'FROM books b',
        explanation: 'Start with all 12 catalog titles in books.',
        previewSql: 'SELECT id, title, author_id, pages, published_year, in_stock FROM books;',
        focusNote: 'Every book row enters the query.',
      },
      {
        phase: 'JOIN',
        clauseSnippet: 'JOIN authors a ON b.author_id = a.id',
        explanation: 'Look up each book\'s author name by matching author_id to authors.id.',
        previewSql: 'SELECT b.title, a.name AS author, b.pages, b.published_year, b.in_stock FROM books b JOIN authors a ON b.author_id = a.id;',
        focusNote: 'Author names are attached to all 12 books.',
      },
      {
        phase: 'WHERE',
        clauseSnippet: 'WHERE b.in_stock = 1 AND b.published_year < 2005',
        explanation: 'Eliminate out-of-stock books and anything published in 2005 or later.',
        previewSql: 'SELECT b.title, a.name AS author, b.pages, b.published_year, b.in_stock FROM books b JOIN authors a ON b.author_id = a.id WHERE b.in_stock = 1 AND b.published_year < 2005;',
        focusNote: 'Only in-stock pre-2005 editions survive.',
      },
      {
        phase: 'SELECT',
        clauseSnippet: 'SELECT b.title, a.name AS author, b.pages, b.published_year',
        explanation: 'Drop the internal in_stock flag column from the visible result.',
        previewSql: 'SELECT b.title, a.name AS author, b.pages, b.published_year FROM books b JOIN authors a ON b.author_id = a.id WHERE b.in_stock = 1 AND b.published_year < 2005;',
        focusNote: 'Exact output columns are shaped.',
      },
      {
        phase: 'ORDER BY',
        clauseSnippet: 'ORDER BY b.pages DESC',
        explanation: 'Rank the remaining books from longest to shortest by page count.',
        previewSql: 'SELECT b.title, a.name AS author, b.pages, b.published_year FROM books b JOIN authors a ON b.author_id = a.id WHERE b.in_stock = 1 AND b.published_year < 2005 ORDER BY b.pages DESC;',
        focusNote: 'Longest classic now sits at row 1.',
      },
      {
        phase: 'LIMIT',
        clauseSnippet: 'LIMIT 3',
        explanation: 'Keep only the top 3 rows and stop.',
        previewSql: 'SELECT b.title, a.name AS author, b.pages, b.published_year FROM books b JOIN authors a ON b.author_id = a.id WHERE b.in_stock = 1 AND b.published_year < 2005 ORDER BY b.pages DESC LIMIT 3;',
        focusNote: 'Final top-3 result ready.',
      },
    ],
  },
];
