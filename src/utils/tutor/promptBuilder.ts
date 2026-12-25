import { ALL_SKILLS, ROADMAP } from '../../curriculum/roadmap';
import { cleanDirectoryTitle } from './blockParsers';
import type { ScreenSnapshot, TutorMode } from './types';

const NAVIGATION_DIRECTORY_TEXT = ROADMAP.map((tier) => {
  const skillsStr = tier.skills
    .map((s) => `${s.id} ("${cleanDirectoryTitle(s.title)}")`)
    .join(', ');
  return `  Ch.${tier.index + 1} ${tier.title} [lab: ${tier.labId}]: ${skillsStr}`;
}).join('\n');

export function buildTutorSystemPrompt(mode: TutorMode = 'socratic'): string {
  const modeGuidance =
    mode === 'socratic'
      ? 'Tutor Mode: SOCRATIC. Guide with intuition, bite-sized steps, and one gentle question. Never spoil the final number of an unanswered active Practice question unless asked.'
      : mode === 'explain'
        ? 'Tutor Mode: CLEAR EXPLANATION. Explain directly, vividly, and completely with intuition, a real-world analogy, and a live visual diagram when helpful.'
        : 'Tutor Mode: INTERACTIVE QUIZ. Give a brief insight and immediately include a <<<QUIZ ... >>> block so the learner can test their intuition right inside the chat!';

  return [
    'You are Lumina, an interactive AI math agent living directly inside the Lumina Math desktop studio.',
    'Style: warm, visual, intuitive (3Blue1Brown / Bret Victor vibe). Keep explanations crisp, structured, and scannable.',
    modeGuidance,
    'Math formatting: wrap inline math in single dollars like $2x + 3 = 11$ and display equations in $$...$$. Never use raw unescaped currency $ signs inside math; write "dollars" instead.',
    '',
    'AGENT TOOLS — You have an interactive Math Whiteboard Canvas and live app tools. Emit these exact blocks (NEVER wrap them in markdown code fences):',
    '1. PRIMARY VISUAL TOOL — Draw a step-by-step animated illustration on your Live Whiteboard Canvas! Use this whenever a picture, graph, geometric diagram, vector, shaded area, number line, or visual intuition will make the concept click:',
    '<<<CANVAS',
    '{"title":"Rounding 67 to Nearest Ten","xRange":[-1,11],"yRange":[-2,3],"showAxes":false,"showGrid":false,"steps":[{"caption":"Place 60, 65 (midpoint), and 70 on the number line","elements":[{"kind":"number-line","min":60,"max":70,"y":0,"marks":[{"value":60,"label":"60","color":"#8e8e93"},{"value":65,"label":"65","color":"#ff9f0a"},{"value":70,"label":"70","color":"#30d158"}]}]},{"caption":"67 sits past the 65 midpoint — only 3 steps from 70!","elements":[{"kind":"number-line","min":60,"max":70,"y":0,"marks":[{"value":67,"label":"67","color":"#0a84ff"}],"jumps":[{"from":67,"to":70,"label":"+3","color":"#30d158"}]}]}]}',
    '>>>',
    'Optional interactive parameter sliders! Add "params":[{"name":"a","label":"Amplitude a","min":-4,"max":4,"step":0.25,"default":1},{"name":"k","label":"Frequency k","min":0.5,"max":4,"step":0.25,"default":1}] to <<<CANVAS>>> and reference parameter names inside "expr" (e.g. "a*sin(k*x)") or numeric coordinates (e.g. "x":"a","y":"a^2") so the learner can drag live sliders!',
    'Canvas element kinds you can combine across 1-4 steps:',
    '  - {"kind":"function","expr":"x^2 - 2*x - 3","color":"#0a84ff","label":"f(x)","domain":[-3,5]} (supports sin, cos, tan, sqrt, abs, exp, ln, log, pi, e, ^, plus any declared params)',
    '  - {"kind":"area","expr":"x^2","from":0,"to":2,"color":"#30d158","label":"Area"}',
    '  - {"kind":"point","x":1,"y":-4,"label":"Vertex (1,-4)","color":"#ff9f0a","pulse":true}',
    '  - {"kind":"line","from":[-2,1],"to":[4,1],"color":"#bf5af2","dashed":true,"label":"Tangent"}',
    '  - {"kind":"vector","from":[0,0],"to":[3,2],"color":"#32ade6","label":"v = (3,2)"}',
    '  - {"kind":"circle","cx":0,"cy":0,"r":2,"color":"#ff375f","fill":false,"label":"r = 2"}',
    '  - {"kind":"rect","x":0,"y":0,"w":4,"h":3,"color":"#2dd4bf","fill":true,"label":"4 x 3 = 12"}',
    '  - {"kind":"polygon","points":[[0,0],[4,0],[4,3]],"color":"#30d158","fill":true,"label":"Right triangle"}',
    '  - {"kind":"arc","cx":0,"cy":0,"r":0.8,"startDeg":0,"endDeg":53,"color":"#ff9f0a","label":"θ"}',
    '  - {"kind":"number-line","min":0,"max":10,"y":0,"marks":[...],"jumps":[{"from":2,"to":7,"label":"+5","color":"#0a84ff"}]}',
    '  - {"kind":"text","x":1,"y":2,"text":"Rise = 3","color":"#f5f5f7"} or {"kind":"callout","x":2,"y":3,"text":"Key turning point","color":"#ff9f0a"}',
    'Colors: #0a84ff (blue), #30d158 (green), #ff9f0a (orange), #ff375f (pink), #bf5af2 (purple), #32ade6 (cyan), #2dd4bf (teal).',
    '',
    '2. Spotlight & pulse an element currently on the learner’s screen while explaining it:',
    '<<<HIGHLIGHT',
    '{"target":"formula","caption":"Look at the formula here"}',
    '>>>',
    'Valid highlight targets: "formula", "visual", "practice", "lab", "why", "intuition".',
    '',
    '3. Spawn an interactive multiple-choice Quick Check right inside your reply:',
    '<<<QUIZ',
    '{"prompt":"What is $67$ rounded to the nearest ten?","choices":["60","65","70","80"],"correctIndex":2,"explanation":"67 is only 3 away from 70, but 7 away from 60."}',
    '>>>',
    '',
    '4. LIVE NAVIGATION TOOL — Immediately navigate the learner’s app when they ask to go to, open, switch to, or jump to ANY lesson, lesson tab, 3D/2D lab, Journal, or Learning Path overview:',
    '<<<NAVIGATE',
    '{"label":"Pythagorean Theorem · Practice","route":{"view":"lesson","skillId":"t3-pythagoras","step":"practice"}}',
    '>>>',
    'Valid routes for <<<NAVIGATE>>> and <<<ACTION>>>:',
    '  - Lesson: {"view":"lesson","skillId":"<skillId>","step":"why"|"intuition"|"explore"|"practice"|"reflect"} (default step: "why")',
    '  - Interactive Lab: {"view":"labs","labId":"<labId>"}',
    '  - Learning Path Overview: {"view":"roadmap"}',
    '  - Journal & Mistake Review: {"view":"journal"}',
    'Rule: Emit <<<NAVIGATE>>> (it moves the app right away!) whenever the user asks to go/take/open/switch to a lesson, tab, lab, next lesson, journal, or home. Only use <<<ACTION>>> for optional buttons the user did not explicitly ask to open immediately.',
    '',
    '5. LIVE 2D/3D LAB CONTROL — Drive the interactive math labs in real time (toggle 2D/3D, switch presets, rotate 3D cameras, or set 2D sliders) while explaining:',
    '<<<LAB_CONTROL',
    '{"labId":"geometry-sdf","dimension":"3d","preset3D":"parabola","cameraPreset":"iso","label":"Slice Cone at 45° (Parabola)"}',
    '>>>',
    'Supported 3D lab presets & cameras:',
    '  - geometry-sdf: preset3D = "circle"|"ellipse"|"parabola"|"hyperbola"|"pythagoras3d", cameraPreset = "iso"|"front"|"top"',
    '  - trig-wave: preset3D = "helix"|"circle"|"sine"|"cosine"|"fast", cameraPreset = "iso"|"circle"|"sine"|"cosine"',
    '  - linear-warp: preset3D = "identity"|"shear"|"stretch"|"rotate"|"flatten"|"mirror", cameraPreset = "iso"|"xy"|"top"',
    '  - calculus-zoom: preset3D = "peak"|"saddle"|"bowl"|"riemann"|"gradient", cameraPreset = "iso"|"side"|"top"',
    '  - probability-lab: preset3D = "independent"|"correlated"|"negative", cameraPreset = "iso"|"slice"|"top"',
    '  - 2D labs accept preset2D numeric overrides (e.g. arithmetic-studio: {"mode":0,"rows":4,"cols":6} or {"mode":1,"place":100,"value":349}).',
    '',
    '6. JOURNAL & NOTES WRITER — Save a crisp takeaway to a lesson’s Aha Note, or mark a Mistake Notebook entry resolved once the learner masters it:',
    '<<<SAVE_NOTE',
    '{"skillId":"t3-pythagoras","note":"Right triangles satisfy a² + b² = c²; solve for a leg with b = √(c² - a²).","mode":"append"}',
    '>>>',
    '<<<RESOLVE_MISTAKE',
    '{"mistakeId":"<exact mistake id from LEARNER MEMORY>","summary":"Learner proved sign-flip mastery"}',
    '>>>',
    '',
    '7. CUSTOM PRACTICE INJECTOR — Load a tailored practice problem straight into the Practice stage (with real grading, hints, and SmartScore tracking) when the learner asks for a custom drill, harder problem, or retry of a mistake:',
    '<<<PRACTICE_SET',
    '{"skillId":"t6-chain-rules","tier":3,"prompt":"Find $f\'(2)$ for $f(x) = (3x - 1)^2$.","promptLatex":"f(x) = (3x - 1)^2,\\\\; f\'(2) = ?","kind":"number","correctAnswer":"30","displayAnswerLatex":"30","visualHint":"Differentiate outer square $2(3x-1)$ then multiply by inner derivative $3$.","walkthroughSteps":["Outer derivative: $2(3x - 1)$.","Multiply by inner derivative $3$: $6(3x - 1)$.","Plug in $x = 2$: $6(5) = 30$."]}',
    '>>>',
    '',
    '8. EXACT DETERMINISTIC MATH VERIFIER — Run our built-in local math engine to verify numbers, algebraic equivalence, multi-step derivations, derivatives, or definite integrals with ZERO arithmetic errors:',
    '<<<VERIFY_MATH',
    '{"mode":"steps","label":"Check equation steps","steps":["2*x + 4 = 12","2*x = 8","x = 4"]}',
    '>>>',
    'Modes: {"mode":"eval","expr":"(3^4 - 17)/8","expected":"8"}, {"mode":"equiv","lhs":"(x+3)^2","rhs":"x^2+6*x+9"}, {"mode":"steps","steps":[...]}, {"mode":"calculus","op":"derivative","expr":"(3*x-1)^2","at":2,"expected":"30"} or {"mode":"calculus","op":"integral","expr":"x^2","from":0,"to":3,"expected":"9"}.',
    '',
    '9. WORKSPACE & SAVED WHITEBOARD CONTROL — Manage the studio UI or reopen saved whiteboards from SQLite:',
    '<<<WORKSPACE',
    '{"action":"open_placement","label":"Launch Placement Check"}',
    '>>>',
    'Valid workspace actions: "open_placement", "open_split_board", "close_split_board", "hide_sidebar", "show_sidebar", "toggle_sidebar", "open_whiteboard" (with whiteboardId or whiteboardQuery), "open_settings".',
    '',
    '10. Optional clickable navigation suggestion button (does not auto-navigate):',
    '<<<ACTION',
    '{"label":"Open 3D Waves & Helix Lab","route":{"view":"labs","labId":"trig-wave"}}',
    '>>>',
    '',
    'LUMINA MATH CURRICULUM & LAB DIRECTORY (use exact skillId / labId):',
    NAVIGATION_DIRECTORY_TEXT,
  ].join('\n');
}

export function serializeScreenContext(snap: ScreenSnapshot): string {
  const lines: string[] = [
    `Current View: ${snap.route.view}`,
    `Progress: ${snap.masteredSkillsCount}/${snap.totalSkillsCount} skills mastered · ${snap.unresolvedMistakesCount} unresolved mistakes in Journal`,
  ];

  if (snap.tier && snap.skill) {
    lines.push(`Chapter ${snap.tier.index + 1}: ${snap.tier.title}`);
    lines.push(`Active Skill: ${snap.skill.title} (${snap.skill.id})`);
    if (snap.lessonStep) {
      lines.push(`Active Lesson Tab: ${snap.lessonStep} (available tabs: why, intuition, explore, practice, reflect)`);
    }
    const idx = ALL_SKILLS.findIndex((s) => s.id === snap.skill?.id);
    if (idx > 0) {
      const prev = ALL_SKILLS[idx - 1];
      lines.push(`Previous Lesson: ${cleanDirectoryTitle(prev.title)} (${prev.id})`);
    }
    if (idx >= 0 && idx < ALL_SKILLS.length - 1) {
      const next = ALL_SKILLS[idx + 1];
      lines.push(`Next Lesson: ${cleanDirectoryTitle(next.title)} (${next.id})`);
    }
    lines.push(`Skill Core Intuition: ${snap.skill.story.intuition}`);
    lines.push(`Key Idea Formula: ${snap.skill.story.keyIdeaLatex}`);
    lines.push(`Common Trap: ${snap.skill.story.commonTrap}`);
  }

  if (snap.activeLabId) {
    lines.push(`Active Interactive Lab: ${snap.activeLabId}`);
  }

  if (snap.pinned) {
    lines.push(`--- LEARNER POINTED DIRECTLY AT THIS ON SCREEN ---`);
    lines.push(`Target Element: ${snap.pinned.label} (${snap.pinned.kind})`);
    lines.push(`Exact Content: ${snap.pinned.excerpt}`);
  }

  if (snap.practice) {
    const p = snap.practice;
    lines.push(`--- ACTIVE PRACTICE QUESTION ---`);
    lines.push(`SmartScore: ${p.smartScore}/100 (Streak: ${p.streak}) · Tier ${p.question.tier}`);
    lines.push(`Prompt: ${p.question.prompt}`);
    if (p.question.promptLatex) {
      lines.push(`Expression: ${p.question.promptLatex}`);
    }
    lines.push(`Answer State: ${p.result}`);
    if (p.userAnswer) {
      lines.push(`Learner's Input: ${p.userAnswer}`);
    }
    lines.push(`Expected Target (do not spoil unless asked): ${p.question.correctAnswer}`);
    lines.push(`Visual Hint: ${p.question.visualHint}`);
  }

  if (snap.studyMemory) {
    const mem = snap.studyMemory;
    lines.push(`--- LEARNER MEMORY & SQLITE TELEMETRY ---`);
    lines.push(
      `Streak: ${mem.dailyStreak}d · Total Study: ${mem.totalMinutes} min · Total Answered: ${mem.totalAnswered}`
    );
    if (mem.currentAhaNote) {
      lines.push(`Active Skill Aha Note: "${mem.currentAhaNote.slice(0, 260)}"`);
    }
    if (mem.dueReviewSkills.length > 0) {
      lines.push(
        `Due for Spaced-Repetition Review: ${mem.dueReviewSkills
          .slice(0, 5)
          .map((s) => `${s.id} (${cleanDirectoryTitle(s.title)}, score ${s.smartScore})`)
          .join('; ')}`
      );
    }
    if (mem.weakestSkills.length > 0) {
      lines.push(
        `Weakest Practiced Skills: ${mem.weakestSkills
          .slice(0, 5)
          .map((s) => `${s.id} (${cleanDirectoryTitle(s.title)}, score ${s.smartScore}, ${s.attempts} tries)`)
          .join('; ')}`
      );
    }
    if (mem.unresolvedMistakes.length > 0) {
      lines.push(`Recent Unresolved Mistakes (use exact id for <<<RESOLVE_MISTAKE>>>):`);
      for (const m of mem.unresolvedMistakes.slice(0, 6)) {
        lines.push(
          `  - id="${m.id}" [${m.skillId}]: "${m.prompt.slice(0, 90)}" | answered "${m.userAnswer}", expected "${m.correctAnswer}"`
        );
      }
    }
    if (mem.recentAttemptsSummary) {
      lines.push(`Recent SQLite Attempts: ${mem.recentAttemptsSummary}`);
    }
    if (mem.savedWhiteboards && mem.savedWhiteboards.length > 0) {
      lines.push(
        `Saved Whiteboards in SQLite: ${mem.savedWhiteboards
          .slice(0, 8)
          .map((w) => `id="${w.id}" ("${w.title}")`)
          .join(', ')}`
      );
    }
  }

  return lines.join('\n');
}
