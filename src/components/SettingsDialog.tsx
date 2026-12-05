import { useEffect, useRef, useState } from 'react';
import { Download, RotateCcw, Upload, X } from 'lucide-react';
import { TEXTURE_SURFACES, useAppTexture } from '../hooks/useAppTexture';

type ColorSchemePref = 'system' | 'light' | 'dark';

interface SettingsDialogProps {
  open: boolean;
  onClose: () => void;
  onExportJson: () => string;
  onImportJson: (raw: string) => boolean;
  onResetProgress: () => void;
}

const SCHEME_KEY = 'lumina-color-scheme';
const SCHEMES: { id: ColorSchemePref; label: string }[] = [
  { id: 'system', label: 'System' },
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
];

function getStoredScheme(): ColorSchemePref {
  try {
    const val = localStorage.getItem(SCHEME_KEY);
    if (val === 'light' || val === 'dark') return val;
  } catch {
    // ignore
  }
  return 'system';
}

function applyScheme(pref: ColorSchemePref) {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (meta) {
    meta.content = pref === 'system' ? 'light dark' : pref;
  }
  try {
    if (pref === 'system') {
      localStorage.removeItem(SCHEME_KEY);
    } else {
      localStorage.setItem(SCHEME_KEY, pref);
    }
  } catch {
    // ignore
  }
}

export function SettingsDialog({
  open,
  onClose,
  onExportJson,
  onImportJson,
  onResetProgress,
}: SettingsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [scheme, setScheme] = useState<ColorSchemePref>(getStoredScheme);
  const { isTextured, allTextured, toggleSurface, setAll } = useAppTexture();
  const [systemDark, setSystemDark] = useState(() =>
    window.matchMedia('(prefers-color-scheme: dark)').matches
  );
  const [statusMsg, setStatusMsg] = useState<{ text: string; isError?: boolean } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [dbStats, setDbStats] = useState<{
    dbPath: string;
    totalAttempts: number;
    totalThreads: number;
    totalWhiteboards: number;
    studyDaysCount: number;
  } | null>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);

    const onStorage = (e: StorageEvent) => {
      if (e.key === SCHEME_KEY) {
        const next = getStoredScheme();
        setScheme(next);
        applyScheme(next);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      mq.removeEventListener('change', onChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const refreshDbStats = () => {
    window.luminaDesktop?.db
      ?.stats()
      .then(setDbStats)
      .catch(() => setDbStats(null));
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setStatusMsg(null);
      setConfirmReset(false);
      refreshDbStats();
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const selectScheme = (next: ColorSchemePref) => {
    setScheme(next);
    applyScheme(next);
  };

  const schemeIdx = SCHEMES.findIndex((s) => s.id === scheme);

  const handleDownload = () => {
    const blob = new Blob([onExportJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lumina-math-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg({ text: 'Backup saved.' });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const ok = onImportJson(text);
      setStatusMsg(
        ok
          ? { text: 'Progress restored.' }
          : { text: 'That file is not a valid Lumina Math backup.', isError: true }
      );
      if (ok) window.setTimeout(refreshDbStats, 300);
    } catch {
      setStatusMsg({ text: 'Could not read that backup file.', isError: true });
    }
    e.target.value = '';
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="settings-title"
      {...({ closedby: 'any' } as Record<string, string>)}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          dialogRef.current?.close();
        }
      }}
      onClose={onClose}
    >
      <div style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: '22px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h1 id="settings-title" className="type-title-3">
            Settings
          </h1>
          <button
            type="button"
            className="dialog-close-btn"
            aria-label="Close settings"
            onClick={() => dialogRef.current?.close()}
          >
            <X size={14} strokeWidth={2.2} />
          </button>
        </div>

        {/* 3-Way Apple Segmented Control for Appearance */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <span className="type-footnote" style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
              Appearance
            </span>
            {scheme === 'system' && (
              <span className="type-caption" style={{ color: 'var(--text-tertiary)' }}>
                Currently {systemDark ? 'Dark' : 'Light'}
              </span>
            )}
          </div>
          <div className="segmented-control segmented-control--3" role="radiogroup" aria-label="Appearance">
            <span
              className="segmented-thumb"
              aria-hidden="true"
              style={{ transform: `translateX(${schemeIdx * 100}%)` }}
            />
            {SCHEMES.map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={scheme === opt.id}
                className={`segmented-btn ${scheme === opt.id ? 'active' : ''}`}
                onClick={() => selectScheme(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Surface Film-Grain Texture (LetAgents-style per-surface switches) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="type-footnote" style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
              Surface Texture
            </span>
            <button
              type="button"
              className="texture-toggle-all-btn"
              onClick={() => setAll(!allTextured)}
            >
              {allTextured ? 'Plain' : 'All'}
            </button>
          </div>
          <div className="texture-surface-list">
            {TEXTURE_SURFACES.map((surface) => {
              const active = isTextured(surface.id);
              return (
                <button
                  key={surface.id}
                  type="button"
                  role="switch"
                  aria-checked={active}
                  className={`texture-surface-row ${active ? 'active' : ''}`}
                  onClick={() => toggleSurface(surface.id)}
                >
                  <div className="texture-surface-copy">
                    <span className="texture-surface-label">{surface.label}</span>
                    <span className="texture-surface-note">{surface.note}</span>
                  </div>
                  <span className={`texture-switch ${active ? 'on' : ''}`} aria-hidden="true" />
                </button>
              );
            })}
          </div>
        </div>

        {/* Backup & Restore */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <span className="type-footnote" style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
            Backup &amp; Restore
          </span>
          <p className="type-subheadline" style={{ margin: 0, color: 'var(--text-secondary)' }}>
            {dbStats
              ? 'Stored durably in local SQLite (WAL mode) on your Mac. Export a JSON snapshot anytime.'
              : 'Your progress stays locally on this device. Export a JSON file anytime to move between Mac and phone.'}
          </p>
          {dbStats && (
            <div className="db-stats-card">
              <div className="db-stats-row">
                <span>SQLite Database</span>
                <code className="tutor-inline-code">lumina.db</code>
              </div>
              <div className="db-stats-metrics tabular">
                <span>{dbStats.totalAttempts} attempts</span>
                <span>·</span>
                <span>{dbStats.totalThreads} threads</span>
                <span>·</span>
                <span>{dbStats.totalWhiteboards} whiteboards</span>
                <span>·</span>
                <span>{dbStats.studyDaysCount} study days</span>
              </div>
            </div>
          )}
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '4px' }}>
            <button type="button" className="btn-secondary" onClick={handleDownload}>
              <Download size={14} strokeWidth={1.85} /> Export JSON
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={14} strokeWidth={1.85} /> Import JSON
            </button>
            <input
              ref={fileInputRef}
              id="lumina-import-backup"
              name="lumina-import-backup"
              type="file"
              accept="application/json"
              style={{ display: 'none' }}
              onChange={handleFileChange}
            />
          </div>
          {statusMsg && (
            <p
              className="type-footnote"
              style={{
                margin: '4px 0 0',
                color: statusMsg.isError ? 'var(--accent-red)' : 'var(--accent-green)',
              }}
            >
              {statusMsg.text}
            </p>
          )}
        </div>

        {/* Safe Reset */}
        <div
          style={{
            paddingTop: '16px',
            borderTop: '1px solid var(--separator)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >
          <span className="type-subheadline" style={{ color: 'var(--text-secondary)' }}>
            Start fresh
          </span>
          {!confirmReset ? (
            <button
              type="button"
              className="btn-ghost"
              style={{ color: 'var(--accent-red)' }}
              onClick={() => setConfirmReset(true)}
            >
              <RotateCcw size={14} strokeWidth={1.85} /> Reset progress
            </button>
          ) : (
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setConfirmReset(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-primary"
                style={{ background: 'var(--accent-red)' }}
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                  setStatusMsg({ text: 'Progress reset.' });
                  window.setTimeout(refreshDbStats, 250);
                }}
              >
                Confirm Reset
              </button>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
