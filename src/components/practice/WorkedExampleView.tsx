import { ArrowLeft, BookOpen, CheckCircle2, RotateCw } from 'lucide-react';
import type { Question, SkillDefinition } from '../../types/math';
import { MathFormula, MathText } from '../MathText';
import { QuestionVisual } from '../QuestionVisual';

export interface WorkedExampleViewProps {
  skill: SkillDefinition;
  exampleQuestion: Question;
  tierLabel: string;
  onAnotherExample: () => void;
  onBack: () => void;
}

export function WorkedExampleView({
  skill,
  exampleQuestion,
  tierLabel,
  onAnotherExample,
  onBack,
}: WorkedExampleViewProps) {
  return (
    <div className="worked-example-panel" aria-label="Worked example">
      <div className="worked-example-head">
        <span className="worked-example-eyebrow">
          <BookOpen size={14} strokeWidth={1.65} />
          Worked Example · {tierLabel}
        </span>
        <button type="button" className="btn-ghost" onClick={onAnotherExample}>
          <RotateCw size={13} strokeWidth={1.85} />
          Another example
        </button>
      </div>

      <div className="worked-example-section">
        <span className="worked-example-label">Question</span>
        <p className="question-prompt" style={{ marginTop: '4px' }}>
          <MathText text={exampleQuestion.prompt} />
        </p>
        {exampleQuestion.promptLatex && (
          <div className="question-latex">
            <MathFormula latex={exampleQuestion.promptLatex} display />
          </div>
        )}
        {exampleQuestion.visual && <QuestionVisual visual={exampleQuestion.visual} />}
      </div>

      <div className="worked-example-key-idea">
        <span className="worked-example-label">Key idea</span>
        <div style={{ margin: '6px 0 4px', overflowX: 'auto' }}>
          <MathFormula latex={skill.story.keyIdeaLatex} />
        </div>
        <p className="type-footnote" style={{ margin: 0, color: 'var(--text-secondary)' }}>
          <MathText text={skill.story.keyIdeaCaption} />
        </p>
      </div>

      <div className="worked-example-section">
        <span className="worked-example-label">Solution</span>
        <ol className="walkthrough-list" style={{ marginTop: '6px' }}>
          {exampleQuestion.walkthroughSteps.map((step, i) => (
            <li key={i}>
              <MathText text={step} />
            </li>
          ))}
        </ol>

        <div className="worked-example-answer">
          <CheckCircle2 size={16} strokeWidth={1.75} color="var(--accent-green)" />
          <span>Answer:</span>
          <strong>
            {exampleQuestion.displayAnswerLatex ? (
              <MathFormula latex={exampleQuestion.displayAnswerLatex} />
            ) : (
              <code>{exampleQuestion.correctAnswer}</code>
            )}
          </strong>
        </div>
      </div>

      <div className="worked-example-footer">
        <button type="button" className="btn-primary" onClick={onBack}>
          <ArrowLeft size={14} strokeWidth={1.85} /> Back to practice
        </button>
      </div>
    </div>
  );
}
