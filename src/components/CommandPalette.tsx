import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ChalkboardTeacher,
  CheckCircle,
  Compass,
  Fire,
  Flask,
  Function as FunctionIcon,
  GearSix,
  LockSimple,
  MagnifyingGlass,
  Notebook,
  Sidebar,
  Sparkle,
  X,
} from '@phosphor-icons/react';
import type { LabId, SkillProgress } from '../types/math';
import { ALL_SKILLS, getTierById, ROADMAP } from '../curriculum/roadmap';
import { LAB_GUIDES } from '../labs/labGuideData';
import type { DesktopSavedWhiteboard } from '../utils/tutorClient';
import { MathFormula, MathText } from './MathText';

interface CommandPaletteProps {
  open: boolean;
  initialTab?: 'jump' | 'formulas';
  onClose: () => void;
  getSkillProgress: (skillId: string) => SkillProgress;
  onSelectSkill: (skillId: string) => void;
  onOpenLab: (labId: LabId) => void;
  onOpenJournal: () => void;
  onOpenRoadmap: () => void;
  onStartDailyReview: () => void;
  onOpenPlacement: () => void;
  onOpenSettings: () => void;
  onToggleSidebar: () => void;
  onToggleTutor: () => void;
  onOpenWhiteboard?: (wb: DesktopSavedWhiteboard) => void;
}

interface PaletteItem {
  id: string;
  group: 'Actions' | 'Lessons' | 'Interactive Labs' | 'Saved Whiteboards';
  title: string;
  subtitle: string;
  searchText: string;
  badge?: string;
  icon: 'action' | 'lesson' | 'lab' | 'board' | 'review' | 'journal' | 'settings' | 'agent' | 'sidebar' | 'placement';
  onSelect: () => void;
}

function stripMathSyntax(s: string): string {
  return s
    .replace(/\$/g, '')
    .replace(/\\pi\b/g, 'π')
    .replace(/\\theta\b/g, 'θ')
    .replace(/\\sigma\b/g, 'σ')
    .replace(/\\mu\b/g, 'μ')
    .trim();
}

export function CommandPalette({
  open,
  initialTab = 'jump',
  onClose,
  getSkillProgress,
  onSelectSkill,
  onOpenLab,
  onOpenJournal,
  onOpenRoadmap,
  onStartDailyReview,
  onOpenPlacement,
  onOpenSettings,
  onToggleSidebar,
  onToggleTutor,
  onOpenWhiteboard,
}: CommandPaletteProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [tab, setTab] = useState<'jump' | 'formulas'>(initialTab);
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const [onlyUnlockedFormulas, setOnlyUnlockedFormulas] = useState(false);
  const [savedBoards, setSavedBoards] = useState<DesktopSavedWhiteboard[]>([]);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open && !el.open) {
      setTab(initialTab);
      setQuery('');
      setActiveIdx(0);
      el.showModal();
      window.setTimeout(() => inputRef.current?.focus(), 20);
      window.luminaDesktop?.db
        ?.listWhiteboards(30)
        .then((rows) => setSavedBoards(rows))
        .catch(() => {});
    } else if (!open && el.open) {
      el.close();
    }
  }, [open, initialTab]);

  const allItems = useMemo<PaletteItem[]>(() => {
    const run = (fn: () => void) => () => {
      onClose();
      fn();
    };

    const actions: PaletteItem[] = [
      {
        id: 'act-daily-review',
        group: 'Actions',
        title: 'Start 5-Minute Daily Review',
        subtitle: 'Mixed recall from due reviews & mistakes',
        searchText: 'daily review mixed practice flashcards recall',
        icon: 'review',
        onSelect: run(onStartDailyReview),
      },
      {
        id: 'act-agent',
        group: 'Actions',
        title: 'Toggle Lumina AI Agent',
        subtitle: 'Open or collapse the multi-soul AI studio',
        searchText: 'tutor agent ai chat whiteboard claude codex antigravity',
        badge: '⌘K',
        icon: 'agent',
        onSelect: run(onToggleTutor),
      },
      {
        id: 'act-journal',
        group: 'Actions',
        title: 'Open Journal & Study Heatmap',
        subtitle: 'Analytics, mistakes, and Aha Notes',
        searchText: 'journal heatmap mistakes notes review analytics',
        badge: '⌘3',
        icon: 'journal',
        onSelect: run(onOpenJournal),
      },
      {
        id: 'act-roadmap',
        group: 'Actions',
        title: 'Go to Learning Path Overview',
        subtitle: 'All 9 chapters and 36 skills',
        searchText: 'overview home roadmap curriculum path',
        badge: '⌘1',
        icon: 'action',
        onSelect: run(onOpenRoadmap),
      },
      {
        id: 'act-placement',
        group: 'Actions',
        title: 'Take Placement Check',
        subtitle: 'Find your ideal starting chapter',
        searchText: 'placement test level diagnostic start',
        icon: 'placement',
        onSelect: run(onOpenPlacement),
      },
      {
        id: 'act-sidebar',
        group: 'Actions',
        title: 'Toggle Curriculum Sidebar (Focus Mode)',
        subtitle: 'Hide or show the left chapter navigator',
        searchText: 'sidebar focus mode collapse hide show',
        badge: '⌘\\',
        icon: 'sidebar',
        onSelect: run(onToggleSidebar),
      },
      {
        id: 'act-settings',
        group: 'Actions',
        title: 'Open Settings & SQLite Database',
        subtitle: 'Backup, import, export, and database telemetry',
        searchText: 'settings sqlite backup export import reset',
        icon: 'settings',
        onSelect: run(onOpenSettings),
      },
    ];

    const lessons: PaletteItem[] = ALL_SKILLS.map((skill) => {
      const tier = getTierById(skill.tierId);
      const prog = getSkillProgress(skill.id);
      const cleanTitle = stripMathSyntax(skill.title);
      return {
        id: `skill-${skill.id}`,
        group: 'Lessons',
        title: cleanTitle,
        subtitle: `Ch. ${(tier?.index ?? 0) + 1} · ${tier?.title ?? ''}`,
        searchText: `${cleanTitle} ${skill.id} ${tier?.title ?? ''} ${skill.story.keyIdeaCaption} chapter ${(tier?.index ?? 0) + 1}`.toLowerCase(),
        badge: prog.smartScore >= 80 ? `${prog.smartScore}% ✓` : prog.smartScore > 0 ? `${prog.smartScore}%` : undefined,
        icon: 'lesson',
        onSelect: run(() => onSelectSkill(skill.id)),
      };
    });

    const labs: PaletteItem[] = ROADMAP.map((tier) => {
      const guide = LAB_GUIDES[tier.labId];
      return {
        id: `lab-${tier.labId}`,
        group: 'Interactive Labs',
        title: tier.labTitle,
        subtitle: `Ch. ${tier.index + 1} · ${guide.shortName}`,
        searchText: `${tier.labTitle} ${tier.labId} ${guide.shortName} ${tier.title} ${guide.has3D ? '3d' : '2d'}`.toLowerCase(),
        badge: guide.has3D ? '3D' : '2D',
        icon: 'lab',
        onSelect: run(() => onOpenLab(tier.labId)),
      };
    });

    const boards: PaletteItem[] = savedBoards.map((wb) => ({
      id: `wb-${wb.id}`,
      group: 'Saved Whiteboards',
      title: wb.title,
      subtitle: wb.subtitle || 'Saved SQLite Whiteboard',
      searchText: `${wb.title} ${wb.subtitle ?? ''} whiteboard canvas`.toLowerCase(),
      icon: 'board',
      onSelect: run(() => onOpenWhiteboard?.(wb)),
    }));

    return [...actions, ...lessons, ...labs, ...boards];
  }, [
    getSkillProgress,
    onClose,
    onOpenJournal,
    onOpenLab,
    onOpenPlacement,
    onOpenRoadmap,
    onOpenSettings,
    onOpenWhiteboard,
    onSelectSkill,
    onStartDailyReview,
    onToggleSidebar,
    onToggleTutor,
    savedBoards,
  ]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems.slice(0, 18);
    const tokens = q.split(/\s+/).filter(Boolean);
    return allItems
      .filter((item) => {
        const hay = `${item.title.toLowerCase()} ${item.subtitle.toLowerCase()} ${item.searchText}`;
        return tokens.every((t) => hay.includes(t));
      })
      .slice(0, 24);
  }, [allItems, query]);

  const filteredFormulas = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_SKILLS.map((skill) => {
      const tier = getTierById(skill.tierId);
      const prog = getSkillProgress(skill.id);
      const unlocked = prog.attempts > 0 || prog.smartScore > 0;
      const mastered = prog.smartScore >= 80;
      return { skill, tier, prog, unlocked, mastered };
    }).filter(({ skill, tier, unlocked }) => {
      if (onlyUnlockedFormulas && !unlocked) return false;
      if (!q) return true;
      const hay = `${stripMathSyntax(skill.title)} ${skill.id} ${tier?.title ?? ''} ${skill.story.keyIdeaLatex} ${skill.story.keyIdeaCaption}`.toLowerCase();
      return q.split(/\s+/).every((tok) => hay.includes(tok));
    });
  }, [getSkillProgress, onlyUnlockedFormulas, query]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query, tab]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (tab !== 'jump' || filteredItems.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => (i + 1) % filteredItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => (i - 1 + filteredItems.length) % filteredItems.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      filteredItems[activeIdx]?.onSelect();
    }
  };

  const renderItemIcon = (kind: PaletteItem['icon']) => {
    switch (kind) {
      case 'review': return <Fire size={15} weight="fill" color="var(--accent-orange)" />;
      case 'agent': return <Sparkle size={15} weight="duotone" color="var(--accent-primary)" />;
      case 'journal': return <Notebook size={15} weight="duotone" color="var(--accent-green)" />;
      case 'lab': return <Flask size={15} weight="duotone" color="var(--accent-purple)" />;
      case 'board': return <ChalkboardTeacher size={15} weight="duotone" color="var(--accent-primary)" />;
      case 'lesson': return <BookOpen size={15} weight="duotone" color="var(--text-secondary)" />;
      case 'settings': return <GearSix size={15} weight="duotone" color="var(--text-secondary)" />;
      case 'sidebar': return <Sidebar size={15} weight="duotone" color="var(--text-secondary)" />;
      case 'placement': return <Compass size={15} weight="duotone" color="var(--accent-primary)" />;
      default: return <ArrowRight size={14} weight="bold" color="var(--text-secondary)" />;
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="cmd-palette"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      onKeyDown={handleKeyDown}
    >
      <div className="cmd-search-bar">
        <MagnifyingGlass size={17} weight="bold" color="var(--text-tertiary)" />
        <input
          ref={inputRef}
          type="text"
          className="cmd-search-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={
            tab === 'jump'
              ? 'Jump to any lesson, 3D lab, saved board, or action...'
              : 'Search 36 formulas, theorems, and intuitions...'
          }
          aria-label="Search Lumina Math"
        />
        <div className="cmd-tab-pills" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'jump'}
            className={`cmd-tab-pill ${tab === 'jump' ? 'active' : ''}`}
            onClick={() => setTab('jump')}
          >
            Quick Jump
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'formulas'}
            className={`cmd-tab-pill ${tab === 'formulas' ? 'active' : ''}`}
            onClick={() => setTab('formulas')}
          >
            <FunctionIcon size={13} weight="bold" />
            Formulas
          </button>
        </div>
        <button type="button" className="dialog-close-btn" aria-label="Close search" onClick={onClose}>
          <X size={14} weight="bold" />
        </button>
      </div>

      {tab === 'jump' ? (
        <div className="cmd-results" role="listbox">
          {filteredItems.length === 0 ? (
            <div className="cmd-empty">
              No lessons, labs, or actions match &ldquo;{query}&rdquo;.
            </div>
          ) : (
            filteredItems.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={idx === activeIdx}
                className={`cmd-row ${idx === activeIdx ? 'active' : ''}`}
                onMouseEnter={() => setActiveIdx(idx)}
                onClick={item.onSelect}
              >
                <span className="cmd-row-icon">{renderItemIcon(item.icon)}</span>
                <span className="cmd-row-text">
                  <span className="cmd-row-title">{item.title}</span>
                  <span className="cmd-row-sub">{item.subtitle}</span>
                </span>
                {item.badge && <span className="cmd-row-badge tabular">{item.badge}</span>}
              </button>
            ))
          )}
        </div>
      ) : (
        <div className="cmd-formulas-body">
          <div className="cmd-formulas-toolbar">
            <span className="type-footnote" style={{ color: 'var(--text-secondary)' }}>
              Showing {filteredFormulas.length} of {ALL_SKILLS.length} core formulas
            </span>
            <label className="cmd-toggle-label">
              <input
                type="checkbox"
                checked={onlyUnlockedFormulas}
                onChange={(e) => setOnlyUnlockedFormulas(e.target.checked)}
              />
              <span>Practiced / Unlocked only</span>
            </label>
          </div>

          <div className="cmd-formulas-grid">
            {filteredFormulas.map(({ skill, tier, unlocked, mastered }) => (
              <article key={skill.id} className="formula-ref-card">
                <div className="formula-ref-head">
                  <div>
                    <div className="formula-ref-ch">
                      Ch. {(tier?.index ?? 0) + 1} · {tier?.title}
                    </div>
                    <h4 className="formula-ref-title">
                      <MathText text={skill.title} />
                    </h4>
                  </div>
                  {mastered ? (
                    <span className="formula-ref-status mastered">
                      <CheckCircle size={12} weight="fill" /> Mastered
                    </span>
                  ) : unlocked ? (
                    <span className="formula-ref-status unlocked">Practiced</span>
                  ) : (
                    <span className="formula-ref-status locked">
                      <LockSimple size={11} weight="bold" /> Preview
                    </span>
                  )}
                </div>

                <div className="formula-ref-math">
                  <MathFormula latex={skill.story.keyIdeaLatex} display />
                </div>

                <p className="formula-ref-caption">
                  <MathText text={skill.story.keyIdeaCaption} />
                </p>

                <div className="formula-ref-actions">
                  <button
                    type="button"
                    className="btn-link"
                    style={{ fontSize: '12.5px', padding: 0 }}
                    onClick={() => {
                      onClose();
                      onSelectSkill(skill.id);
                    }}
                  >
                    Open Lesson <ArrowRight size={12} weight="bold" />
                  </button>
                  <button
                    type="button"
                    className="btn-link"
                    style={{ fontSize: '12.5px', padding: 0, color: 'var(--text-secondary)' }}
                    onClick={() => {
                      onClose();
                      onOpenLab(skill.labId);
                    }}
                  >
                    <Flask size={12} weight="duotone" /> Lab
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      <div className="cmd-footer">
        <span><kbd>↑</kbd><kbd>↓</kbd> navigate</span>
        <span><kbd>↵</kbd> open</span>
        <span><kbd>Esc</kbd> close</span>
        <span style={{ marginLeft: 'auto' }}><kbd>⌘P</kbd> Spotlight · <kbd>⌘⇧F</kbd> Formulas</span>
      </div>
    </dialog>
  );
}
