// Turns a .dxh read problem into the plain-language message shown to the user:
// which error it is, and where in the file it happened.
import { messages, type ProblemKey } from '../ui/messages';
import { describeJsonPath } from './locateJsonPath';
import type { DxhReadProblem } from './readDxh';

export interface ReadProblemDescription {
  readonly key: ProblemKey;
  /** Where the problem is, such as "Line 214 is missing a comma at the end." */
  readonly where: string;
  /** Line to highlight in the file, when there is one. */
  readonly line: number | null;
}

const { fileProblems } = messages;

function syntaxReason(reason: string): string {
  const reasons: Record<string, string> = fileProblems.syntaxReasons;
  return reasons[reason] ?? fileProblems.syntaxReasons.unknown;
}

export function describeReadProblem(problem: DxhReadProblem): ReadProblemDescription {
  switch (problem.kind) {
    case 'syntax':
      return {
        key: 'fileSyntax',
        where: fileProblems.syntaxAtLine(problem.position.line, syntaxReason(problem.reason)),
        line: problem.position.line,
      };
    case 'invalid': {
      const reason = fileProblems.invalidReasons[problem.problem](problem.detail);
      const field = describeJsonPath(problem.path);
      return {
        key: 'fileInvalid',
        where: fileProblems.invalidAtLine(problem.position.line, field, reason),
        line: problem.position.line,
      };
    }
    case 'newer-version':
      return { key: 'fileNewer', where: fileProblems.newerVersion(problem.version), line: null };
    case 'not-dxh':
      return { key: 'fileNotDxh', where: '', line: null };
  }
}
