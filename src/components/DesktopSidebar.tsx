import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  ChevronRight,
  Compass,
  FlaskConical,
  Moon,
  NotebookText,
  PanelLeft,
  Settings,
  Sun,
} from 'lucide-react';
import { useColorScheme } from '../hooks/useColorScheme';
import type { LabId, SkillProgress, TierId } from '../types/math';
import type { AppRoute } from '../utils/router';
import { ALL_SKILLS, ROADMAP } from '../curriculum/roadmap';
import { ChapterIcon } from './ChapterIcon';
import { MathText } from './MathText';
import { SkillStatusIcon } from './SkillStatusIcon';

interface DesktopSidebarProps {
  open: boolean;
  isElectronMac: boolean;
  route: AppRoute;
  activeTierId?: TierId;
  activeSkillId?: string;
  dailyStreak?: number;
  masteredCount: number;
  journalBadgeCount: number;
  getSkillProgress: (skillId: string) => SkillProgress;
  onNavigate: (route: AppRoute) => void;
  onSelectSkill: (skillId: string) => void;
  onOpenLab: (labId: LabId) => void;
  onOpenPlacement: () => void;
  onOpenSettings: () => void;
  onToggleSidebar: () => void;
}

export const DesktopSidebar: React.FC<DesktopSidebarProps> = React.memo(({
  open,
  isElectronMac,
  route,
  activeTierId,
  activeSkillId,
  masteredCount,
  journalBadgeCount,
  getSkillProgress,
  onNavigate,
  onSelectSkill,
  onOpenLab,
  onOpenPlacement,
  onOpenSettings,
  onToggleSidebar,
}) => {
  const [expandedTiers, setExpandedTiers] = useState<Record<string, boolean>>(() => ({
    [activeTierId ?? ROADMAP[0].id]: true,
  }));
  const { resolvedTheme, setScheme } = useColorScheme();

  useEffect(() => {
    if (activeTierId) {
      setExpandedTiers((prev) => (prev[activeTierId] ? prev : { ...prev, [activeTierId]: true }));
    }
  }, [activeTierId]);

  const toggleTier = (tierId: string) => {
    setExpandedTiers((prev) => ({ ...prev, [tierId]: !prev[tierId] }));
  };

  const totalSkills = ALL_SKILLS.length;
  const pct = Math.round((masteredCount / Math.max(1, totalSkills)) * 100);

  return (
    <aside
      className={`desktop-sidebar ${open ? 'open' : 'collapsed'} ${isElectronMac ? 'is-electron-mac' : ''}`}
      aria-label="Curriculum Sidebar"
      aria-hidden={!open}
      inert={!open}
    >
      {/* Native macOS Traffic-Light Header Strip */}
      <div className="sidebar-header">
        <button
          type="button"
          className="sidebar-brand"
          onClick={() => onNavigate({ view: 'roadmap' })}
          title="Lumina Math Overview"
        >
          <span className="brand-mark brand-mark--sm" aria-hidden="true">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <line x1="3" y1="12" x2="21" y2="12" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.4" />
              <path
                d="M3 12c2.2-6 4.8-6 7 0s4.8 6 7 0c.7-2 1.4-3.2 2-3.8"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="sidebar-brand-title">Lumina</span>
        </button>

        <button
          type="button"
          className="icon-btn sidebar-collapse-btn"
          onClick={onToggleSidebar}
          title="Toggle Sidebar (⌘\)"
          aria-label="Toggle Sidebar"
        >
          <PanelLeft size={16} strokeWidth={1.65} />
        </button>
      </div>

      {/* Scrollable macOS Source List */}
      <div className="sidebar-scroll">
        <div className="sidebar-section">
          <span className="sidebar-section-label">Workspace</span>
          <button
            type="button"
            className={`sidebar-nav-item ${route.view === 'roadmap' ? 'active' : ''}`}
            onClick={() => onNavigate({ view: 'roadmap' })}
          >
            <BookOpen size={15} strokeWidth={1.65} />
            <span className="sidebar-nav-text">Overview</span>
            <span className="sidebar-kbd">⌘1</span>
          </button>

          <button
            type="button"
            className={`sidebar-nav-item ${route.view === 'labs' ? 'active' : ''}`}
            onClick={() =>
              onOpenLab(route.view === 'labs' ? route.labId : 'arithmetic-studio')
            }
          >
            <FlaskConical size={15} strokeWidth={1.65} />
            <span className="sidebar-nav-text">Interactive Labs</span>
            <span className="sidebar-kbd">⌘2</span>
          </button>

          <button
            type="button"
            className={`sidebar-nav-item ${route.view === 'journal' ? 'active' : ''}`}
            onClick={() => onNavigate({ view: 'journal' })}
          >
            <NotebookText size={15} strokeWidth={1.65} />
            <span className="sidebar-nav-text">Journal & Review</span>
            {journalBadgeCount > 0 ? (
              <span className="sidebar-badge">{journalBadgeCount}</span>
            ) : (
              <span className="sidebar-kbd">⌘3</span>
            )}
          </button>

          <button
            type="button"
            className="sidebar-nav-item"
            onClick={onOpenPlacement}
          >
            <Compass size={15} strokeWidth={1.65} />
            <span className="sidebar-nav-text">Placement Check</span>
          </button>
        </div>

        <div className="sidebar-section">
          <div className="sidebar-section-head">
            <span className="sidebar-section-label">Curriculum</span>
            <span className="sidebar-section-meta tabular">
              {masteredCount}/{totalSkills}
            </span>
          </div>

          <div className="sidebar-tree">
            {ROADMAP.map((tier) => {
              const isExpanded = Boolean(expandedTiers[tier.id]);
              const masteredInTier = tier.skills.filter(
                (s) => getSkillProgress(s.id).smartScore >= 80
              ).length;
              const isCurrentTier = route.view === 'lesson' && activeTierId === tier.id;

              return (
                <div key={tier.id} className="sidebar-chapter">
                  <button
                    type="button"
                    className={`sidebar-chapter-btn ${isCurrentTier ? 'in-path' : ''}`}
                    aria-expanded={isExpanded}
                    onClick={() => toggleTier(tier.id)}
                  >
                    <ChevronRight
                      size={12}
                      strokeWidth={1.9}
                      className={`sidebar-caret ${isExpanded ? 'open' : ''}`}
                    />
                    <ChapterIcon tierId={tier.id} size="sm" />
                    <span className="sidebar-chapter-title">
                      {tier.index + 1}. {tier.title}
                    </span>
                    <span className="sidebar-chapter-count tabular">
                      {masteredInTier}/{tier.skills.length}
                    </span>
                  </button>

                  {isExpanded && (
                    <div className="sidebar-skill-list">
                      {tier.skills.map((skill) => {
                        const sp = getSkillProgress(skill.id);
                        const isActive =
                          route.view === 'lesson' && activeSkillId === skill.id;
                        return (
                          <button
                            key={skill.id}
                            type="button"
                            className={`sidebar-skill-btn ${isActive ? 'active' : ''}`}
                            onClick={() => onSelectSkill(skill.id)}
                          >
                            <SkillStatusIcon smartScore={sp.smartScore} />
                            <span className="sidebar-skill-title">
                              <MathText text={skill.title} />
                            </span>
                            {sp.smartScore > 0 && (
                              <span
                                className={`sidebar-skill-score tabular ${sp.smartScore >= 80 ? 'mastered' : ''}`}
                              >
                                {sp.smartScore}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Footer — Blended Path Progress + Animated Light/Dark Toggle */}
      <div className="sidebar-footer">
        <div className="sidebar-mastery">
          <div className="sidebar-mastery-top">
            <span className="sidebar-mastery-label">Path Mastery</span>
            <span className="sidebar-mastery-pct tabular">{pct}%</span>
          </div>
          <div
            className="sidebar-mastery-track"
            role="progressbar"
            aria-label="Overall path mastery"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="sidebar-mastery-fill" style={{ width: `${Math.max(pct, 2)}%` }} />
          </div>
        </div>

        <div className="sidebar-footer-row">
          <div className="sidebar-theme-toggle" role="radiogroup" aria-label="Theme">
            <span
              className="sidebar-theme-thumb"
              aria-hidden="true"
              style={{
                transform: `translateX(${resolvedTheme === 'dark' ? '100%' : '0%'})`,
              }}
            />
            <button
              type="button"
              role="radio"
              aria-checked={resolvedTheme === 'light'}
              className={`sidebar-theme-btn ${resolvedTheme === 'light' ? 'active' : ''}`}
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                setScheme('light', {
                  x: e.clientX || rect.left + rect.width / 2,
                  y: e.clientY || rect.top + rect.height / 2,
                });
              }}
              title="Switch to Light Mode"
            >
              <Sun size={13} strokeWidth={1.75} className="sidebar-theme-icon" />
              <span>Light</span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={resolvedTheme === 'dark'}
              className={`sidebar-theme-btn ${resolvedTheme === 'dark' ? 'active' : ''}`}
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                setScheme('dark', {
                  x: e.clientX || rect.left + rect.width / 2,
                  y: e.clientY || rect.top + rect.height / 2,
                });
              }}
              title="Switch to Dark Mode"
            >
              <Moon size={13} strokeWidth={1.75} className="sidebar-theme-icon" />
              <span>Dark</span>
            </button>
          </div>

          <button
            type="button"
            className="icon-btn"
            aria-label="Settings"
            title="Settings & Backup"
            onClick={onOpenSettings}
          >
            <Settings size={15} strokeWidth={1.65} />
          </button>
        </div>
      </div>
    </aside>
  );
});
