import { TRACKS } from '../data/tracks';
import type { TrackId } from '../lib/types';

interface TrackSwitcherProps {
  activeTrack: TrackId;
  onSelectTrack: (track: TrackId) => void;
  includeAll?: boolean;
  allSelected?: boolean;
  onSelectAll?: () => void;
}

export function TrackSwitcher({
  activeTrack,
  onSelectTrack,
  includeAll = false,
  allSelected = false,
  onSelectAll,
}: TrackSwitcherProps) {
  return (
    <div
      role="tablist"
      aria-label="Choose language track"
      className="inline-flex max-w-full items-center gap-1 overflow-x-auto border border-border-heavy bg-bg p-1"
    >
      {includeAll && (
        <button
          type="button"
          role="tab"
          aria-selected={allSelected}
          onClick={onSelectAll}
          className={`px-3 py-1.5 font-mono text-[0.72rem] font-bold uppercase tracking-[0.06em] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
            allSelected
              ? 'border border-border-heavy bg-accent text-accent-ink'
              : 'border border-transparent text-ink-dim hover:text-ink'
          }`}
        >
          All Tracks
        </button>
      )}

      {TRACKS.map((track) => {
        const active = !allSelected && activeTrack === track.id;
        return (
          <button
            key={track.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelectTrack(track.id)}
            className={`px-3 py-1.5 font-mono text-[0.72rem] font-bold uppercase tracking-[0.06em] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              active
                ? 'border border-border-heavy bg-accent text-accent-ink'
                : 'border border-transparent text-ink-dim hover:text-ink'
            }`}
          >
            {track.shortName}
          </button>
        );
      })}
    </div>
  );
}
