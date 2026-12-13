export type PromptPresetId = 'none' | 'review' | 'debug' | 'architecture' | 'refactor' | 'custom';

export interface PromptPreset {
  id: PromptPresetId;
  label: string;
  template: string;
}

export const PROMPT_PRESETS: PromptPreset[] = [
  {
    id: 'none',
    label: 'None',
    template: '',
  },
  {
    id: 'review',
    label: 'Code Review',
    template:
      'Review the attached codebase for bugs, edge cases, security risks, and maintainability issues. Cite exact file paths and propose concrete fixes.',
  },
  {
    id: 'debug',
    label: 'Debug',
    template:
      'Help diagnose the root cause of an issue in the attached codebase. Trace the relevant execution path, cite exact file paths, and suggest a minimal fix.',
  },
  {
    id: 'architecture',
    label: 'Architecture',
    template:
      'Explain the high-level architecture, key modules, and data flow of this codebase concisely. Highlight the main entry points and responsibilities.',
  },
  {
    id: 'refactor',
    label: 'Refactor',
    template:
      'Suggest targeted refactors to improve clarity, reduce duplication, and simplify control flow without changing external behavior. Cite exact file paths.',
  },
  {
    id: 'custom',
    label: 'Custom',
    template: '',
  },
];
