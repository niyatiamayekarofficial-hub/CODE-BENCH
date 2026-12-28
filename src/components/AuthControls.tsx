import { useEffect, useRef, useState } from 'react';
import { LogIn, LogOut, User as UserIcon } from 'lucide-react';
import { signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';

interface AuthControlsProps {
  user: User | null;
  authReady: boolean;
  syncError: string | null;
}

export function AuthControls({ user, authReady, syncError }: AuthControlsProps) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const handleSignIn = async () => {
    setBusy(true);
    setError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setError(
          code === 'auth/popup-blocked'
            ? 'Popup blocked. Allow popups to sign in.'
            : 'Could not sign in. Please try again.'
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    setError(null);
    try {
      await signOut(auth);
      setOpen(false);
    } catch {
      setError('Could not sign out.');
    } finally {
      setBusy(false);
    }
  };

  if (!authReady) {
    return (
      <div
        aria-hidden="true"
        className="h-[38px] w-[38px] border border-border-soft bg-panel sm:w-[96px]"
      />
    );
  }

  if (!user) {
    return (
      <div className="relative">
        <button
          type="button"
          onClick={handleSignIn}
          disabled={busy}
          aria-label="Sign in with Google to sync progress"
          className="inline-flex h-[38px] items-center gap-1.5 border border-border-heavy bg-card px-2.5 sm:px-3 font-mono text-[0.7rem] font-bold uppercase tracking-[0.06em] text-ink shadow-print-sm hover:bg-panel disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors whitespace-nowrap shrink-0"
        >
          <LogIn className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
          <span className="hidden sm:inline">{busy ? 'Signing in' : 'Sign In'}</span>
        </button>

        {error && (
          <div
            role="alert"
            className="absolute right-0 top-[44px] z-30 w-60 border-2 border-accent bg-err-bg px-3 py-2 font-mono text-[0.7rem] text-err-ink shadow-print-sm"
          >
            {error}
          </div>
        )}
      </div>
    );
  }

  const label = user.displayName?.split(' ')[0] || user.email?.split('@')[0] || 'Account';
  const initial = label.charAt(0).toUpperCase();

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="inline-flex h-[38px] items-center gap-2 border border-border-heavy bg-card px-2.5 sm:px-3 font-mono text-[0.7rem] font-bold uppercase tracking-[0.06em] text-ink shadow-print-sm hover:bg-panel focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors whitespace-nowrap shrink-0"
      >
        {user.photoURL ? (
          <img
            src={user.photoURL}
            alt=""
            referrerPolicy="no-referrer"
            className="h-5 w-5 border border-border-heavy object-cover"
          />
        ) : (
          <span className="flex h-5 w-5 items-center justify-center border border-border-heavy bg-sage text-[10px] font-bold text-ink">
            {initial || <UserIcon className="h-3 w-3" />}
          </span>
        )}
        <span className="hidden sm:inline max-w-[92px] truncate">{label}</span>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-[44px] z-30 w-64 border-2 border-border-heavy bg-card p-3.5 shadow-print"
        >
          <div className="border-b border-border-soft pb-3">
            <p className="truncate font-mono text-xs font-bold text-ink">
              {user.displayName || 'Signed in'}
            </p>
            {user.email && (
              <p className="mt-0.5 truncate font-mono text-[0.7rem] text-ink-dim">
                {user.email}
              </p>
            )}
            <p className="mt-2 font-mono text-[0.68rem] uppercase tracking-[0.05em] text-ok-text">
              {syncError ? 'Cloud sync paused' : 'Progress synced to your account'}
            </p>
          </div>

          {syncError && (
            <p className="mt-2.5 border border-accent bg-err-bg px-2.5 py-2 font-mono text-[0.68rem] text-err-ink">
              {syncError}
            </p>
          )}

          {error && (
            <p className="mt-2.5 border border-accent bg-err-bg px-2.5 py-2 font-mono text-[0.68rem] text-err-ink">
              {error}
            </p>
          )}

          <button
            type="button"
            role="menuitem"
            onClick={handleSignOut}
            disabled={busy}
            className="mt-3 flex w-full items-center justify-center gap-2 border border-border-heavy bg-panel px-3 py-2 font-mono text-[0.72rem] font-bold uppercase tracking-[0.06em] text-ink hover:bg-sage disabled:opacity-60 transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Sign Out
          </button>
        </div>
      )}
    </div>
  );
}
