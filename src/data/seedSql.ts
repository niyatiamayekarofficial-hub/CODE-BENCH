export interface ColumnDef {
  name: string;
  type: string;
  isPk?: boolean;
  isFk?: boolean;
  references?: string;
}

export interface TableSchema {
  name: string;
  description: string;
  rowCount: number;
  columns: ColumnDef[];
}

export const BOOKSHOP_SEED_SQL = `
PRAGMA foreign_keys = ON;

DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS books;
DROP TABLE IF EXISTS customers;
DROP TABLE IF EXISTS authors;

CREATE TABLE authors (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  country TEXT NOT NULL,
  birth_year INTEGER NOT NULL
);

CREATE TABLE books (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  author_id INTEGER NOT NULL,
  genre TEXT NOT NULL,
  price REAL NOT NULL,
  pages INTEGER NOT NULL,
  published_year INTEGER NOT NULL,
  in_stock INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (author_id) REFERENCES authors(id)
);

CREATE TABLE customers (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  city TEXT NOT NULL,
  joined_year INTEGER NOT NULL,
  tier TEXT NOT NULL
);

CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL,
  book_id INTEGER NOT NULL,
  quantity INTEGER NOT NULL,
  order_date TEXT NOT NULL,
  status TEXT NOT NULL,
  FOREIGN KEY (customer_id) REFERENCES customers(id),
  FOREIGN KEY (book_id) REFERENCES books(id)
);

INSERT INTO authors (id, name, country, birth_year) VALUES
  (1, 'Ursula K. Le Guin', 'USA', 1929),
  (2, 'Haruki Murakami', 'Japan', 1949),
  (3, 'Chimamanda Ngozi Adichie', 'Nigeria', 1977),
  (4, 'Italo Calvino', 'Italy', 1923),
  (5, 'Octavia E. Butler', 'USA', 1947),
  (6, 'Ted Chiang', 'USA', 1967),
  (7, 'Han Kang', 'South Korea', 1970),
  (8, 'Gabriel Garcia Marquez', 'Colombia', 1927);

INSERT INTO books (id, title, author_id, genre, price, pages, published_year, in_stock) VALUES
  (1, 'The Left Hand of Darkness', 1, 'Sci-Fi', 16.50, 304, 1969, 1),
  (2, 'A Wizard of Earthsea', 1, 'Fantasy', 13.99, 205, 1968, 1),
  (3, 'Kafka on the Shore', 2, 'Fiction', 17.50, 467, 2002, 1),
  (4, 'Norwegian Wood', 2, 'Fiction', 15.00, 296, 1987, 0),
  (5, 'Americanah', 3, 'Fiction', 18.00, 588, 2013, 1),
  (6, 'Half of a Yellow Sun', 3, 'Historical', 16.99, 448, 2006, 1),
  (7, 'Invisible Cities', 4, 'Fiction', 14.50, 165, 1972, 1),
  (8, 'Kindred', 5, 'Sci-Fi', 15.99, 287, 1979, 1),
  (9, 'Parable of the Sower', 5, 'Sci-Fi', 17.99, 345, 1993, 0),
  (10, 'Stories of Your Life', 6, 'Sci-Fi', 16.00, 304, 2002, 1),
  (11, 'The Vegetarian', 7, 'Fiction', 14.99, 188, 2007, 1),
  (12, 'One Hundred Years of Solitude', 8, 'Historical', 19.50, 417, 1967, 1);

INSERT INTO customers (id, name, email, city, joined_year, tier) VALUES
  (1, 'Maya Patel', 'maya@example.com', 'Portland', 2022, 'Member'),
  (2, 'Jonah Brooks', 'jonah@example.com', 'Seattle', 2021, 'Plus'),
  (3, 'Linnea Holm', 'linnea@example.com', 'Chicago', 2023, 'Member'),
  (4, 'Mateo Ruiz', 'mateo@example.com', 'Austin', 2020, 'Plus'),
  (5, 'Chloe Martin', 'chloe@example.com', 'Boston', 2024, 'Member'),
  (6, 'Kenji Sato', 'kenji@example.com', 'Portland', 2022, 'Plus'),
  (7, 'Priya Nair', 'priya@example.com', 'Seattle', 2023, 'Member'),
  (8, 'Samira Haddad', 'samira@example.com', 'Denver', 2024, 'Member');

INSERT INTO orders (id, customer_id, book_id, quantity, order_date, status) VALUES
  (1, 1, 1, 1, '2026-01-12', 'completed'),
  (2, 1, 7, 2, '2026-02-04', 'completed'),
  (3, 2, 3, 1, '2026-01-20', 'completed'),
  (4, 2, 5, 2, '2026-02-11', 'completed'),
  (5, 2, 10, 1, '2026-03-01', 'pending'),
  (6, 3, 2, 1, '2026-01-28', 'completed'),
  (7, 3, 11, 1, '2026-02-19', 'cancelled'),
  (8, 4, 12, 2, '2026-01-05', 'completed'),
  (9, 4, 8, 1, '2026-02-22', 'completed'),
  (10, 4, 1, 1, '2026-03-03', 'completed'),
  (11, 6, 6, 2, '2026-01-15', 'completed'),
  (12, 6, 10, 2, '2026-02-27', 'completed'),
  (13, 7, 7, 1, '2026-02-08', 'completed'),
  (14, 7, 4, 1, '2026-02-14', 'cancelled'),
  (15, 7, 11, 2, '2026-03-05', 'pending');
`;

export const INITIAL_SCHEMA: TableSchema[] = [
  {
    name: 'authors',
    description: 'Writers represented in the bookshop catalog.',
    rowCount: 8,
    columns: [
      { name: 'id', type: 'INTEGER', isPk: true },
      { name: 'name', type: 'TEXT' },
      { name: 'country', type: 'TEXT' },
      { name: 'birth_year', type: 'INTEGER' },
    ],
  },
  {
    name: 'books',
    description: 'Titles, pricing, page length, and stock flags.',
    rowCount: 12,
    columns: [
      { name: 'id', type: 'INTEGER', isPk: true },
      { name: 'title', type: 'TEXT' },
      { name: 'author_id', type: 'INTEGER', isFk: true, references: 'authors.id' },
      { name: 'genre', type: 'TEXT' },
      { name: 'price', type: 'REAL' },
      { name: 'pages', type: 'INTEGER' },
      { name: 'published_year', type: 'INTEGER' },
      { name: 'in_stock', type: 'INTEGER' },
    ],
  },
  {
    name: 'customers',
    description: 'Registered readers and membership tiers.',
    rowCount: 8,
    columns: [
      { name: 'id', type: 'INTEGER', isPk: true },
      { name: 'name', type: 'TEXT' },
      { name: 'email', type: 'TEXT' },
      { name: 'city', type: 'TEXT' },
      { name: 'joined_year', type: 'INTEGER' },
      { name: 'tier', type: 'TEXT' },
    ],
  },
  {
    name: 'orders',
    description: 'Individual book purchases with status tracking.',
    rowCount: 15,
    columns: [
      { name: 'id', type: 'INTEGER', isPk: true },
      { name: 'customer_id', type: 'INTEGER', isFk: true, references: 'customers.id' },
      { name: 'book_id', type: 'INTEGER', isFk: true, references: 'books.id' },
      { name: 'quantity', type: 'INTEGER' },
      { name: 'order_date', type: 'TEXT' },
      { name: 'status', type: 'TEXT' },
    ],
  },
];

export interface RelationDef {
  fromTable: string;
  fromColumn: string;
  toTable: string;
  toColumn: string;
  label: string;
}

export const SCHEMA_RELATIONS: RelationDef[] = [
  {
    fromTable: 'books',
    fromColumn: 'author_id',
    toTable: 'authors',
    toColumn: 'id',
    label: 'Many books → 1 author',
  },
  {
    fromTable: 'orders',
    fromColumn: 'customer_id',
    toTable: 'customers',
    toColumn: 'id',
    label: 'Many orders → 1 customer',
  },
  {
    fromTable: 'orders',
    fromColumn: 'book_id',
    toTable: 'books',
    toColumn: 'id',
    label: 'Many orders → 1 book',
  },
];
