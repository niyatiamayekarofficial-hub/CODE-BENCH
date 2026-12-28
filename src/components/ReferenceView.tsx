import { useMemo, useState } from 'react';
import { ArrowUpRight, Search } from 'lucide-react';
import { ALL_REFERENCES, getTrackMeta } from '../data/tracks';
import type { TrackId, TrackReferenceItem } from '../lib/types';
import { TrackSwitcher } from './TrackSwitcher';

interface ReferenceViewProps {
  activeTrack: TrackId;
  onSelectTrack: (track: TrackId) => void;
  onTryInSandbox: (track: TrackId, code: string) => void;
}

export function ReferenceView({
  activeTrack,
  onSelectTrack,
  onTryInSandbox,
}: ReferenceViewProps) {
  const [search, setSearch] = useState('');
  const [showAllTracks, setShowAllTracks] = useState(true);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ALL_REFERENCES.filter((item) => {
      if (!showAllTracks && item.track !== activeTrack) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.syntax.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.track.toLowerCase().includes(q)
      );
    });
  }, [search, showAllTracks, activeTrack]);

  const grouped = useMemo(() => {
    const map = new Map<string, TrackReferenceItem[]>();
    for (const item of filtered) {
      const key = `${getTrackMeta(item.track).name} · ${item.category}`;
      const list = map.get(key) || [];
      list.push(item);
      map.set(key, list);
    }
    return Array.from(map.entries());
  }, [filtered]);

  return (
    <div className="mx-auto w-full max-w-[1240px] px-5 py-8 sm:px-10">
      <div className="border-b-2 border-border-heavy pb-6">
        <h1 className="font-display text-[28px] font-bold tracking-tight text-ink sm:text-[32px]">
          Quick Reference
        </h1>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-ink-dim">
          Search core syntax across SQL, NoSQL, Python, JavaScript, and Node.js. Click Try to load any snippet straight into its live sandbox.
        </p>

        <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-dim" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search syntax (e.g. JOIN, $group, async, fs)"
              aria-label="Search syntax reference"
              className="w-full border-2 border-border-heavy bg-card py-2 pl-9 pr-3 font-mono text-xs text-ink placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-accent/30"
            />
          </div>

          <TrackSwitcher
            activeTrack={activeTrack}
            includeAll
            allSelected={showAllTracks}
            onSelectAll={() => setShowAllTracks(true)}
            onSelectTrack={(t) => {
              setShowAllTracks(false);
              onSelectTrack(t);
            }}
          />
        </div>
      </div>

      {grouped.length === 0 ? (
        <div className="py-16 text-center font-mono text-sm text-ink-dim">
          No entries match "{search}".
        </div>
      ) : (
        <div className="mt-8 space-y-10">
          {grouped.map(([groupTitle, items]) => (
            <section key={groupTitle}>
              <h2 className="mb-4 font-display text-lg font-bold text-ink">
                {groupTitle}
              </h2>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col border-2 border-border-heavy bg-card p-5 shadow-print-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-mono text-[14px] font-bold text-ink">
                        {item.title}
                      </h3>
                      <button
                        type="button"
                        onClick={() => onTryInSandbox(item.track, item.example)}
                        className="inline-flex items-center gap-1 font-mono text-[11px] font-bold uppercase text-accent hover:underline whitespace-nowrap shrink-0"
                      >
                        Try
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <p className="mt-2 text-sm leading-relaxed text-ink-dim">
                      {item.description}
                    </p>

                    <div className="mt-4 overflow-x-auto border border-border-soft bg-panel px-3 py-2 font-mono text-[12px] text-ink">
                      {item.syntax}
                    </div>

                    <pre className="mt-2.5 overflow-x-auto border border-border-soft bg-bg px-3 py-2 font-mono text-[12px] leading-relaxed text-ink">
                      {item.example}
                    </pre>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
