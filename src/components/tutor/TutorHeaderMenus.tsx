import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Crosshair,
  Ellipsis,
  ExternalLink,
  Eye,
  History,
  PanelRightClose,
  Plus,
  Presentation,
  RotateCcw,
  X,
} from 'lucide-react';
import type { AgentSoulId, SoulInfo } from '../../utils/tutorClient';
import type { TutorMode } from '../../utils/tutorProtocol';
import { ProviderIcon } from '../ProviderIcon';

const SOUL_ITEMS: { id: AgentSoulId; short: string; label: string }[] = [
  { id: 'antigravity', short: 'AGY', label: 'Antigravity' },
  { id: 'claude', short: 'Claude', label: 'Claude Code' },
  { id: 'codex', short: 'Codex', label: 'Codex' },
];

const MODE_ITEMS: { id: TutorMode; label: string; desc: string }[] = [
  { id: 'socratic', label: 'Socratic', desc: 'Guided questions & hints' },
  { id: 'explain', label: 'Explain', desc: 'Clear visual intuition' },
  { id: 'quiz', label: 'Quiz', desc: 'Interactive checks' },
];

export interface TutorHeaderMenusProps {
  activeSoul: AgentSoulId;
  onSelectSoul: (soul: AgentSoulId) => void;
  souls: SoulInfo[];
  mode: TutorMode;
  onSelectMode: (mode: TutorMode) => void;
  streaming: boolean;
  isLive: boolean;
  bridgeTitle: string;
  screenLabel: string;
  splitBoardOpen: boolean;
  hasActiveCanvas: boolean;
  onToggleSplitBoard: () => void;
  pointMode: boolean;
  onTogglePointMode: () => void;
  libraryOpen: boolean;
  onToggleLibrary: () => void;
  hasMessages: boolean;
  onNewThread: () => void;
  onClose: () => void;
  isPopout?: boolean;
  onPopout?: () => void;
  onDockBack?: () => void;
  isCustomWidth?: boolean;
  onResetWidth?: () => void;
}

export const TutorHeaderMenus: React.FC<TutorHeaderMenusProps> = ({
  activeSoul,
  onSelectSoul,
  souls,
  mode,
  onSelectMode,
  streaming,
  isLive,
  bridgeTitle,
  screenLabel,
  splitBoardOpen,
  hasActiveCanvas,
  onToggleSplitBoard,
  pointMode,
  onTogglePointMode,
  libraryOpen,
  onToggleLibrary,
  hasMessages,
  onNewThread,
  onClose,
  isPopout = false,
  onPopout,
  onDockBack,
  isCustomWidth = false,
  onResetWidth,
}) => {
  const [openMenu, setOpenMenu] = useState<'model' | 'tools' | null>(null);
  const headRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!openMenu) return;
    const onPointerDown = (e: PointerEvent) => {
      if (headRef.current && !headRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpenMenu(null);
      }
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, [openMenu]);

  const currentSoulMeta = SOUL_ITEMS.find((s) => s.id === activeSoul) ?? SOUL_ITEMS[0];
  const currentModeMeta = MODE_ITEMS.find((m) => m.id === mode) ?? MODE_ITEMS[1];
  const hasActiveTool = splitBoardOpen || pointMode || libraryOpen;

  return (
    <div
      ref={headRef}
      className={`tutor-drawer-head ${isPopout ? 'tutor-drawer-head--popout' : ''}`}
    >
      {/* Left: Grouped Model + Tutor Style Selector */}
      <div className="tutor-head-left">
        <div className="tutor-menu-anchor">
          <button
            type="button"
            className={`tutor-model-trigger ${openMenu === 'model' ? 'open' : ''}`}
            aria-haspopup="menu"
            aria-expanded={openMenu === 'model'}
            onClick={() => setOpenMenu((m) => (m === 'model' ? null : 'model'))}
            title={bridgeTitle}
          >
            <span className={`tutor-avatar-ring ${streaming ? 'active' : ''}`}>
              <ProviderIcon soul={activeSoul} size={16} />
            </span>
            <span className="tutor-model-trigger-copy">
              <span className="tutor-model-trigger-top">
                <span className="tutor-model-name">{currentSoulMeta.short}</span>
                <span className="tutor-model-sep" aria-hidden="true">·</span>
                <span className="tutor-model-mode">{currentModeMeta.label}</span>
                <span
                  className={`tutor-bridge-dot-badge ${isLive ? 'live' : ''}`}
                  aria-hidden="true"
                />
                <ChevronDown size={12} strokeWidth={2} className="tutor-model-caret" />
              </span>
              <span className="tutor-context-pill">
                <Eye size={10} strokeWidth={1.75} style={{ flexShrink: 0 }} />
                <span className="tutor-context-text">{screenLabel}</span>
              </span>
            </span>
          </button>

          {openMenu === 'model' && (
            <div className="tutor-popover-menu tutor-popover-menu--left" role="menu">
              <div className="tutor-popover-section-label">Model</div>
              {SOUL_ITEMS.map((item) => {
                const info = souls.find((s) => s.id === item.id);
                const avail = info?.available ?? false;
                const selected = activeSoul === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={selected}
                    className={`tutor-popover-item ${selected ? 'selected' : ''} ${!avail ? 'muted' : ''}`}
                    onClick={() => {
                      onSelectSoul(item.id);
                      setOpenMenu(null);
                    }}
                  >
                    <ProviderIcon soul={item.id} size={14} />
                    <span className="tutor-popover-item-copy">
                      <span className="tutor-popover-item-title">{item.label}</span>
                      {!avail && <span className="tutor-popover-item-sub">Not found on PATH</span>}
                    </span>
                    <span className="tutor-popover-item-right">
                      {avail && <span className="tutor-popover-avail-dot" aria-hidden="true" />}
                      {selected && <Check size={13} strokeWidth={2.2} />}
                    </span>
                  </button>
                );
              })}

              <div className="tutor-popover-divider" role="separator" />
              <div className="tutor-popover-section-label">Tutor Style</div>
              {MODE_ITEMS.map((item) => {
                const selected = mode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={selected}
                    className={`tutor-popover-item ${selected ? 'selected' : ''}`}
                    onClick={() => {
                      onSelectMode(item.id);
                      setOpenMenu(null);
                    }}
                  >
                    <span className="tutor-popover-item-copy">
                      <span className="tutor-popover-item-title">{item.label}</span>
                      <span className="tutor-popover-item-sub">{item.desc}</span>
                    </span>
                    <span className="tutor-popover-item-right">
                      {selected && <Check size={13} strokeWidth={2.2} />}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Right: Minimal Actions + Grouped Tools/Window Menu */}
      <div className="tutor-head-actions">
        {hasMessages && (
          <button
            type="button"
            className="icon-btn"
            title="New thread (previous thread stays saved)"
            aria-label="New thread"
            onClick={onNewThread}
          >
            <Plus size={15} strokeWidth={1.85} />
          </button>
        )}

        <div className="tutor-menu-anchor">
          <button
            type="button"
            className={`icon-btn tutor-more-btn ${openMenu === 'tools' || hasActiveTool ? 'active' : ''}`}
            aria-haspopup="menu"
            aria-expanded={openMenu === 'tools'}
            aria-label="Studio tools and window options"
            title="Tools, Whiteboard, History & Window"
            onClick={() => setOpenMenu((m) => (m === 'tools' ? null : 'tools'))}
          >
            <Ellipsis size={16} strokeWidth={1.9} />
            {(hasActiveCanvas && !splitBoardOpen) || pointMode ? (
              <span className="tutor-more-dot" aria-hidden="true" />
            ) : null}
          </button>

          {openMenu === 'tools' && (
            <div className="tutor-popover-menu tutor-popover-menu--right" role="menu">
              <div className="tutor-popover-section-label">Studio Tools</div>

              <button
                type="button"
                role="menuitem"
                className={`tutor-popover-item ${splitBoardOpen ? 'selected' : ''}`}
                onClick={() => {
                  onToggleSplitBoard();
                  setOpenMenu(null);
                }}
              >
                <Presentation size={14} strokeWidth={1.7} />
                <span className="tutor-popover-item-copy">
                  <span className="tutor-popover-item-title">Math Whiteboard</span>
                  <span className="tutor-popover-item-sub">
                    {splitBoardOpen ? 'Close side-by-side board' : 'Sketch & animate together'}
                  </span>
                </span>
                <span className="tutor-popover-item-right">
                  {splitBoardOpen ? (
                    <Check size={13} strokeWidth={2.2} />
                  ) : hasActiveCanvas ? (
                    <span className="tutor-popover-accent-dot" aria-hidden="true" />
                  ) : null}
                </span>
              </button>

              {!isPopout && (
                <button
                  type="button"
                  role="menuitem"
                  className={`tutor-popover-item ${pointMode ? 'selected' : ''}`}
                  onClick={() => {
                    onTogglePointMode();
                    setOpenMenu(null);
                  }}
                >
                  <Crosshair size={14} strokeWidth={1.7} />
                  <span className="tutor-popover-item-copy">
                    <span className="tutor-popover-item-title">Point at Screen</span>
                    <span className="tutor-popover-item-sub">
                      {pointMode ? 'Stop pointing' : 'Click any formula or lab to pin'}
                    </span>
                  </span>
                  <span className="tutor-popover-item-right">
                    {pointMode && <Check size={13} strokeWidth={2.2} />}
                  </span>
                </button>
              )}

              <button
                type="button"
                role="menuitem"
                className={`tutor-popover-item ${libraryOpen ? 'selected' : ''}`}
                onClick={() => {
                  onToggleLibrary();
                  setOpenMenu(null);
                }}
              >
                <History size={14} strokeWidth={1.7} />
                <span className="tutor-popover-item-copy">
                  <span className="tutor-popover-item-title">Threads &amp; Boards</span>
                  <span className="tutor-popover-item-sub">Browse saved SQLite history</span>
                </span>
                <span className="tutor-popover-item-right">
                  {libraryOpen && <Check size={13} strokeWidth={2.2} />}
                </span>
              </button>

              <div className="tutor-popover-divider" role="separator" />
              <div className="tutor-popover-section-label">Window</div>

              {isPopout ? (
                <button
                  type="button"
                  role="menuitem"
                  className="tutor-popover-item"
                  onClick={() => {
                    setOpenMenu(null);
                    onDockBack?.();
                  }}
                >
                  <PanelRightClose size={14} strokeWidth={1.7} />
                  <span className="tutor-popover-item-copy">
                    <span className="tutor-popover-item-title">Dock Back to Studio</span>
                    <span className="tutor-popover-item-sub">Return to right sidebar</span>
                  </span>
                </button>
              ) : (
                onPopout && (
                  <button
                    type="button"
                    role="menuitem"
                    className="tutor-popover-item"
                    onClick={() => {
                      setOpenMenu(null);
                      onPopout();
                    }}
                  >
                    <ExternalLink size={14} strokeWidth={1.7} />
                    <span className="tutor-popover-item-copy">
                      <span className="tutor-popover-item-title">Pop Out Window</span>
                      <span className="tutor-popover-item-sub">Open as standalone window</span>
                    </span>
                  </button>
                )
              )}

              {!isPopout && isCustomWidth && onResetWidth && (
                <button
                  type="button"
                  role="menuitem"
                  className="tutor-popover-item"
                  onClick={() => {
                    onResetWidth();
                    setOpenMenu(null);
                  }}
                >
                  <RotateCcw size={13} strokeWidth={1.75} />
                  <span className="tutor-popover-item-copy">
                    <span className="tutor-popover-item-title">Reset Panel Width</span>
                  </span>
                </button>
              )}
            </div>
          )}
        </div>

        {isPopout ? (
          <button
            type="button"
            className="icon-btn"
            title="Dock back to main studio window"
            aria-label="Dock back to Studio"
            onClick={onDockBack}
          >
            <PanelRightClose size={15} strokeWidth={1.75} />
          </button>
        ) : (
          <>
            {onPopout && (
              <button
                type="button"
                className="icon-btn"
                title="Pop out Lumina Agent as its own window"
                aria-label="Pop out window"
                onClick={onPopout}
              >
                <ExternalLink size={14} strokeWidth={1.75} />
              </button>
            )}
            <button
              type="button"
              className="icon-btn"
              title="Collapse Studio (⌘K)"
              aria-label="Collapse Studio"
              onClick={onClose}
            >
              <X size={15} strokeWidth={1.85} />
            </button>
          </>
        )}
      </div>
    </div>
  );
};
