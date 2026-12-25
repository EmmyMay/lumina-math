import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Flame,
  FlaskConical,
  Lock,
  NotebookText,
  PanelLeft,
  Presentation,
  Search,
  Settings,
  Sigma,
  Sparkles,
  X,
} from 'lucide-react';
import type { LabId, SkillProgress } from '../types/math';
import { ALL_SKILLS, getTierById, ROADMAP } from '../curriculum/roadmap';
import { LAB_GUIDES } from '../labs/labGuideData';
import { useDialogBackdropClose } from '../hooks/useDialogBackdropClose';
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

type PaletteGroup = 'Actions' | 'Lessons' | 'Interactive Labs' | 'Saved Whiteboards';

const GROUP_ORDER: PaletteGroup[] = [
  'Actions',
  'Lessons',
  'Interactive Labs',
  'Saved Whiteboards',
];

interface PaletteItem {
  id: string;
  group: PaletteGroup;
  title: string;
  subtitle: string;
  searchText: string;
  badge?: string;
  icon:
    | 'action'
    | 'lesson'
    | 'lab'
    | 'board'
    | 'review'
    | 'journal'
    | 'settings'
    | 'agent'
    | 'sidebar'
    | 'placement';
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

  const backdropHandlers = useDialogBackdropClose(dialogRef, onClose);

  // Open/close native <dialog> and load saved whiteboards on open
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

  // Sync tab switch (e.g. pressing ⌘⇧F while Quick Jump is already open)
  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    window.setTimeout(() => inputRef.current?.focus(), 10);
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
        subtitle: `All ${ROADMAP.length} chapters and ${ALL_SKILLS.length} skills`,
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
        badge:
          prog.smartScore >= 80
            ? `${prog.smartScore}% ✓`
            : prog.smartScore > 0
              ? `${prog.smartScore}%`
              : undefined,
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

  const { flatItems, groupedSections } = useMemo(() => {
    const q = query.trim().toLowerCase();
    let matched: PaletteItem[];

    if (!q) {
      // Curated slice from every group so Labs & Saved Whiteboards are immediately discoverable
      const actions = allItems.filter((i) => i.group === 'Actions').slice(0, 5);
      const lessons = allItems.filter((i) => i.group === 'Lessons').slice(0, 6);
      const labs = allItems.filter((i) => i.group === 'Interactive Labs').slice(0, 4);
      const boards = allItems.filter((i) => i.group === 'Saved Whiteboards').slice(0, 4);
      matched = [...actions, ...lessons, ...labs, ...boards];
    } else {
      const tokens = q.split(/\s+/).filter(Boolean);
      matched = allItems
        .filter((item) => {
          const hay = `${item.title.toLowerCase()} ${item.subtitle.toLowerCase()} ${item.searchText}`;
          return tokens.every((t) => hay.includes(t));
        })
        .slice(0, 24);
    }

    const sections: { group: PaletteGroup; items: { item: PaletteItem; flatIndex: number }[] }[] = [];
    const ordered: PaletteItem[] = [];
    for (const group of GROUP_ORDER) {
      const groupItems = matched.filter((item) => item.group === group);
      if (groupItems.length === 0) continue;
      const indexed = groupItems.map((item) => {
        const flatIndex = ordered.length;
        ordered.push(item);
        return { item, flatIndex };
      });
      sections.push({ group, items: indexed });
    }

    return { flatItems: ordered, groupedSections: sections };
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

  const activeItem = tab === 'jump' ? flatItems[activeIdx] : undefined;
  const activeOptionId = activeItem ? `cmd-opt-${activeItem.id}` : undefined;

  useEffect(() => {
    if (!open || tab !== 'jump' || !activeOptionId) return;
    const node = document.getElementById(activeOptionId);
    node?.scrollIntoView({ block: 'nearest' });
  }, [activeOptionId, open, tab]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (tab !== 'jump' || flatItems.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => (i + 1) % flatItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => (i - 1 + flatItems.length) % flatItems.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      flatItems[activeIdx]?.onSelect();
    }
  };

  const renderItemIcon = (kind: PaletteItem['icon']) => {
    switch (kind) {
      case 'review': return <Flame size={15} strokeWidth={1.7} />;
      case 'agent': return <Sparkles size={15} strokeWidth={1.7} />;
      case 'journal': return <NotebookText size={15} strokeWidth={1.7} />;
      case 'lab': return <FlaskConical size={15} strokeWidth={1.7} />;
      case 'board': return <Presentation size={15} strokeWidth={1.7} />;
      case 'lesson': return <BookOpen size={15} strokeWidth={1.7} />;
      case 'settings': return <Settings size={15} strokeWidth={1.7} />;
      case 'sidebar': return <PanelLeft size={15} strokeWidth={1.7} />;
      case 'placement': return <Compass size={15} strokeWidth={1.7} />;
      default: return <ArrowRight size={14} strokeWidth={1.8} />;
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="cmd-palette"
      aria-label="Command Palette & Formula Sheet"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onPointerDown={backdropHandlers.onPointerDown}
      onClick={backdropHandlers.onClick}
      onKeyDown={handleKeyDown}
    >
      <div className="cmd-search-bar">
        <Search size={16} strokeWidth={1.8} color="var(--text-tertiary)" aria-hidden="true" />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded={tab === 'jump' && flatItems.length > 0}
          aria-controls="cmd-palette-listbox"
          aria-activedescendant={activeOptionId}
          aria-autocomplete="list"
          className="cmd-search-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={
            tab === 'jump'
              ? 'Jump to any lesson, 3D lab, saved board, or action...'
              : `Search ${ALL_SKILLS.length} formulas, theorems, and intuitions...`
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
            <Sigma size={13} strokeWidth={1.8} />
            Formulas
          </button>
        </div>
        <button type="button" className="dialog-close-btn" aria-label="Close search" onClick={onClose}>
          <X size={14} strokeWidth={2} />
        </button>
      </div>

      {tab === 'jump' ? (
        <div id="cmd-palette-listbox" className="cmd-results" role="listbox" aria-label="Quick Jump results">
          {flatItems.length === 0 ? (
            <div className="cmd-empty">
              No lessons, labs, or actions match &ldquo;{query}&rdquo;.
            </div>
          ) : (
            groupedSections.map((section) => (
              <div
                key={section.group}
                className="cmd-group-section"
                role="group"
                aria-label={section.group}
              >
                <div className="cmd-group-header">{section.group}</div>
                {section.items.map(({ item, flatIndex }) => (
                  <button
                    key={item.id}
                    id={`cmd-opt-${item.id}`}
                    type="button"
                    role="option"
                    aria-selected={flatIndex === activeIdx}
                    className={`cmd-row ${flatIndex === activeIdx ? 'active' : ''}`}
                    onMouseEnter={() => setActiveIdx(flatIndex)}
                    onClick={item.onSelect}
                  >
                    <span className="cmd-row-icon" aria-hidden="true">
                      {renderItemIcon(item.icon)}
                    </span>
                    <span className="cmd-row-text">
                      <span className="cmd-row-title">{item.title}</span>
                      <span className="cmd-row-sub">{item.subtitle}</span>
                    </span>
                    {item.badge && <span className="cmd-row-badge tabular">{item.badge}</span>}
                  </button>
                ))}
              </div>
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
                      <CheckCircle2 size={12} strokeWidth={1.8} /> Mastered
                    </span>
                  ) : unlocked ? (
                    <span className="formula-ref-status unlocked">Practiced</span>
                  ) : (
                    <span className="formula-ref-status locked">
                      <Lock size={11} strokeWidth={1.8} /> Preview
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
                    Open Lesson <ArrowRight size={12} strokeWidth={1.9} />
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
                    <FlaskConical size={12} strokeWidth={1.75} /> Lab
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
