import { useState } from 'react';
import { SCHEMA_RELATIONS } from '../data/seedSql';

interface ErDiagramProps {
  onSelectTable?: (tableName: string) => void;
}

interface NodePos {
  name: string;
  x: number;
  y: number;
  w: number;
  cols: { name: string; tag?: string }[];
}

const NODES: NodePos[] = [
  {
    name: 'authors',
    x: 24,
    y: 28,
    w: 176,
    cols: [
      { name: 'id', tag: 'PK' },
      { name: 'name' },
      { name: 'country' },
      { name: 'birth_year' },
    ],
  },
  {
    name: 'books',
    x: 266,
    y: 20,
    w: 184,
    cols: [
      { name: 'id', tag: 'PK' },
      { name: 'title' },
      { name: 'author_id', tag: 'FK' },
      { name: 'genre' },
      { name: 'price' },
      { name: 'pages' },
    ],
  },
  {
    name: 'orders',
    x: 520,
    y: 20,
    w: 184,
    cols: [
      { name: 'id', tag: 'PK' },
      { name: 'customer_id', tag: 'FK' },
      { name: 'book_id', tag: 'FK' },
      { name: 'quantity' },
      { name: 'order_date' },
      { name: 'status' },
    ],
  },
  {
    name: 'customers',
    x: 266,
    y: 206,
    w: 184,
    cols: [
      { name: 'id', tag: 'PK' },
      { name: 'name' },
      { name: 'city' },
      { name: 'joined_year' },
      { name: 'tier' },
    ],
  },
];

export function ErDiagram({ onSelectTable }: ErDiagramProps) {
  const [activeTable, setActiveTable] = useState<string | null>(null);

  const isRelHighlighted = (from: string, to: string) =>
    activeTable === from || activeTable === to;

  return (
    <div className="overflow-x-auto border-2 border-border-heavy bg-card p-4 shadow-print-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[0.72rem]">
        <p className="font-semibold text-ink">
          Hover or click a table to highlight foreign-key links and preview rows.
        </p>
        <p className="text-ink-dim">PK = PRIMARY KEY · FK = FOREIGN KEY</p>
      </div>

      <svg
        viewBox="0 0 728 346"
        className="w-full min-w-[560px] h-auto select-none"
        role="img"
        aria-label="Entity relationship diagram for authors, books, orders, and customers tables"
      >
        <path
          d="M 200 66 C 232 66, 234 94, 266 94"
          fill="none"
          stroke={isRelHighlighted('authors', 'books') ? 'var(--theme-accent)' : 'var(--theme-ink-faint)'}
          strokeWidth={isRelHighlighted('authors', 'books') ? 2.5 : 1.5}
        />
        <circle cx={200} cy={66} r={3.5} fill={isRelHighlighted('authors', 'books') ? 'var(--theme-accent)' : 'var(--theme-ink)'} />
        <circle cx={266} cy={94} r={3.5} fill={isRelHighlighted('authors', 'books') ? 'var(--theme-accent)' : 'var(--theme-ink)'} />

        <path
          d="M 450 58 C 486 58, 484 94, 520 94"
          fill="none"
          stroke={isRelHighlighted('books', 'orders') ? 'var(--theme-accent)' : 'var(--theme-ink-faint)'}
          strokeWidth={isRelHighlighted('books', 'orders') ? 2.5 : 1.5}
        />
        <circle cx={450} cy={58} r={3.5} fill={isRelHighlighted('books', 'orders') ? 'var(--theme-accent)' : 'var(--theme-ink)'} />
        <circle cx={520} cy={94} r={3.5} fill={isRelHighlighted('books', 'orders') ? 'var(--theme-accent)' : 'var(--theme-ink)'} />

        <path
          d="M 450 244 C 498 244, 486 76, 520 76"
          fill="none"
          stroke={isRelHighlighted('customers', 'orders') ? 'var(--theme-accent)' : 'var(--theme-ink-faint)'}
          strokeWidth={isRelHighlighted('customers', 'orders') ? 2.5 : 1.5}
        />
        <circle cx={450} cy={244} r={3.5} fill={isRelHighlighted('customers', 'orders') ? 'var(--theme-accent)' : 'var(--theme-ink)'} />
        <circle cx={520} cy={76} r={3.5} fill={isRelHighlighted('customers', 'orders') ? 'var(--theme-accent)' : 'var(--theme-ink)'} />

        {NODES.map((node) => {
          const headerH = 28;
          const rowH = 19;
          const totalH = headerH + node.cols.length * rowH + 8;
          const isActive = activeTable === node.name;
          const isConnected = SCHEMA_RELATIONS.some(
            (r) =>
              (r.fromTable === activeTable && r.toTable === node.name) ||
              (r.toTable === activeTable && r.fromTable === node.name)
          );

          return (
            <g
              key={node.name}
              transform={`translate(${node.x}, ${node.y})`}
              onMouseEnter={() => setActiveTable(node.name)}
              onMouseLeave={() => setActiveTable(null)}
              onClick={() => onSelectTable?.(node.name)}
              className="cursor-pointer"
            >
              <rect
                width={node.w}
                height={totalH}
                rx={0}
                fill="var(--theme-bg)"
                stroke={isActive ? 'var(--theme-accent)' : 'var(--theme-ink)'}
                strokeWidth={isActive ? 2.5 : isConnected ? 2 : 1.5}
              />
              <rect
                width={node.w}
                height={headerH}
                fill={isActive ? 'var(--theme-accent)' : 'var(--theme-sage)'}
              />
              <line x1={0} y1={headerH} x2={node.w} y2={headerH} stroke="var(--theme-border-heavy)" strokeWidth={1.5} />
              <text
                x={12}
                y={18.5}
                fontFamily="JetBrains Mono, monospace"
                fontSize={12.5}
                fontWeight={700}
                fill={isActive ? 'var(--theme-accent-ink)' : 'var(--theme-ink)'}
              >
                {node.name}
              </text>

              {node.cols.map((col, idx) => (
                <g key={col.name} transform={`translate(12, ${headerH + 17 + idx * rowH})`}>
                  <text fontFamily="JetBrains Mono, monospace" fontSize={11.5} fill="var(--theme-border-heavy)">
                    {col.name}
                  </text>
                  {col.tag && (
                    <text
                      x={node.w - 24}
                      textAnchor="end"
                      fontFamily="JetBrains Mono, monospace"
                      fontSize={10.5}
                      fontWeight={700}
                      fill={col.tag === 'PK' ? 'var(--theme-accent)' : 'var(--theme-ink-dim)'}
                    >
                      {col.tag}
                    </text>
                  )}
                </g>
              ))}
            </g>
          );
        })}
      </svg>

      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 border-t border-border-soft pt-2.5 font-mono text-xs text-ink-dim">
        {SCHEMA_RELATIONS.map((rel) => (
          <span
            key={`${rel.fromTable}-${rel.fromColumn}`}
            className={
              isRelHighlighted(rel.fromTable, rel.toTable) ? 'font-bold text-accent' : ''
            }
          >
            {rel.fromTable}.{rel.fromColumn} → {rel.toTable}.{rel.toColumn}
          </span>
        ))}
      </div>
    </div>
  );
}
