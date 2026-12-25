import React, { useMemo, useState } from 'react';
import { Plus, Presentation, Search, Trash2, X } from 'lucide-react';
import type { DesktopSavedWhiteboard, DesktopTutorThread } from '../../utils/tutorClient';
import { ProviderIcon } from '../ProviderIcon';

export interface TutorLibraryDrawerProps {
  threads: DesktopTutorThread[];
  savedBoards: DesktopSavedWhiteboard[];
  activeThreadId: string;
  onStartNewThread: () => void;
  onLoadThread: (thread: DesktopTutorThread) => void;
  onDeleteThread: (threadId: string) => void;
  onOpenSavedBoard: (wb: DesktopSavedWhiteboard) => void;
  onDeleteSavedBoard: (id: string) => void;
}

export const TutorLibraryDrawer: React.FC<TutorLibraryDrawerProps> = ({
  threads,
  savedBoards,
  activeThreadId,
  onStartNewThread,
  onLoadThread,
  onDeleteThread,
  onOpenSavedBoard,
  onDeleteSavedBoard,
}) => {
  const [libraryTab, setLibraryTab] = useState<'threads' | 'boards'>('threads');
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();

  const filteredThreads = useMemo(() => {
    if (!q) return threads;
    return threads.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        (t.skillId ?? '').toLowerCase().includes(q) ||
        t.soul.toLowerCase().includes(q) ||
        t.mode.toLowerCase().includes(q)
    );
  }, [threads, q]);

  const filteredBoards = useMemo(() => {
    if (!q) return savedBoards;
    return savedBoards.filter(
      (wb) =>
        wb.title.toLowerCase().includes(q) ||
        (wb.subtitle ?? '').toLowerCase().includes(q) ||
        (wb.skillId ?? '').toLowerCase().includes(q)
    );
  }, [savedBoards, q]);

  return (
    <div className="tutor-library-panel" role="region" aria-label="Saved threads and whiteboards">
      <div className="tutor-library-head">
        <div className="tutor-library-tabs">
          <button
            type="button"
            className={`tutor-lib-tab ${libraryTab === 'threads' ? 'active' : ''}`}
            onClick={() => setLibraryTab('threads')}
          >
            Threads ({q ? `${filteredThreads.length}/${threads.length}` : threads.length})
          </button>
          <button
            type="button"
            className={`tutor-lib-tab ${libraryTab === 'boards' ? 'active' : ''}`}
            onClick={() => setLibraryTab('boards')}
          >
            Whiteboards ({q ? `${filteredBoards.length}/${savedBoards.length}` : savedBoards.length})
          </button>
        </div>
        <button type="button" className="tutor-lib-new" onClick={onStartNewThread}>
          <Plus size={12} strokeWidth={2} /> New
        </button>
      </div>

      {/* Live Search Input */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          padding: '5px 9px',
          borderRadius: '8px',
          border: '1px solid var(--separator)',
          background: 'var(--bg-surface)',
          marginBottom: '6px',
        }}
      >
        <Search size={12} strokeWidth={1.8} style={{ color: 'var(--text-tertiary)', flexShrink: 0 }} />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={
            libraryTab === 'threads'
              ? 'Search saved threads...'
              : 'Search saved whiteboards...'
          }
          aria-label="Search saved threads and whiteboards"
          style={{
            flex: 1,
            minWidth: 0,
            border: 'none',
            outline: 'none',
            background: 'transparent',
            color: 'var(--text-primary)',
            fontSize: '12px',
          }}
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
            style={{
              border: 'none',
              background: 'transparent',
              color: 'var(--text-tertiary)',
              cursor: 'pointer',
              padding: 0,
              display: 'inline-flex',
            }}
          >
            <X size={12} strokeWidth={2} />
          </button>
        )}
      </div>

      <div className="tutor-library-list">
        {libraryTab === 'threads' ? (
          threads.length === 0 ? (
            <p className="tutor-lib-empty">
              Your conversations are saved automatically in SQLite (`lumina.db`). Start asking to create your first thread.
            </p>
          ) : filteredThreads.length === 0 ? (
            <p className="tutor-lib-empty">No threads match &ldquo;{query}&rdquo;.</p>
          ) : (
            filteredThreads.map((t) => (
              <div
                key={t.id}
                className={`tutor-lib-row ${t.id === activeThreadId ? 'active' : ''}`}
              >
                <button
                  type="button"
                  className="tutor-lib-item-btn"
                  onClick={() => onLoadThread(t)}
                >
                  <ProviderIcon
                    soul={t.soul === 'claude' || t.soul === 'codex' ? t.soul : 'antigravity'}
                    size={14}
                  />
                  <span className="tutor-lib-item-meta">
                    <strong>{t.title}</strong>
                    <span>
                      {t.messageCount ?? 0} msgs · {new Date(t.updatedAt).toLocaleDateString()}
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Delete thread"
                  title="Delete thread"
                  onClick={() => onDeleteThread(t.id)}
                >
                  <Trash2 size={13} strokeWidth={1.7} />
                </button>
              </div>
            ))
          )
        ) : savedBoards.length === 0 ? (
          <p className="tutor-lib-empty">
            Every whiteboard the Agent draws is archived here automatically for 1-click replay.
          </p>
        ) : filteredBoards.length === 0 ? (
          <p className="tutor-lib-empty">No whiteboards match &ldquo;{query}&rdquo;.</p>
        ) : (
          filteredBoards.map((wb) => (
            <div key={wb.id} className="tutor-lib-row">
              <button
                type="button"
                className="tutor-lib-item-btn"
                onClick={() => onOpenSavedBoard(wb)}
              >
                <Presentation size={15} strokeWidth={1.65} />
                <span className="tutor-lib-item-meta">
                  <strong>{wb.title}</strong>
                  <span>{wb.subtitle || new Date(wb.updatedAt).toLocaleDateString()}</span>
                </span>
              </button>
              <button
                type="button"
                className="icon-btn"
                aria-label="Delete saved whiteboard"
                title="Delete saved whiteboard"
                onClick={() => onDeleteSavedBoard(wb.id)}
              >
                <Trash2 size={13} strokeWidth={1.7} />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
