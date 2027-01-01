import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Cpu,
  Loader2,
  Lock,
  Terminal,
  XCircle,
} from 'lucide-react';
import type { CaseResult, SubmissionExecutionResponse, Verdict } from '../types/domain';
import { ErrorBanner } from './ui/StateViews';

type CaseFilter = 'all' | 'passed' | 'failed' | 'hidden';
export type ExecutionMode = 'visible' | 'custom' | 'submit' | null;

interface ExecutionResultsPanelProps {
  isRunning: boolean;
  runningLabel: string;
  result: SubmissionExecutionResponse | null;
  lastMode: ExecutionMode;
  execError: string;
  customInputEcho: string;
}

const VERDICT_META: Record<
  Verdict,
  { label: string; subtitle: string; className: string }
> = {
  ACCEPTED: {
    label: 'ACCEPTED',
    subtitle: 'All test cases passed.',
    className: 'badge-accepted',
  },
  WRONG_ANSWER: {
    label: 'WRONG ANSWER',
    subtitle: 'Output mismatch on one or more test cases.',
    className: 'badge-error',
  },
  TIME_LIMIT_EXCEEDED: {
    label: 'TIME LIMIT EXCEEDED',
    subtitle: 'Execution exceeded the allowed time limit.',
    className: 'badge-berry',
  },
  MEMORY_LIMIT_EXCEEDED: {
    label: 'MEMORY LIMIT EXCEEDED',
    subtitle: 'Execution exceeded the memory limit.',
    className: 'badge-berry',
  },
  RUNTIME_ERROR: {
    label: 'RUNTIME ERROR',
    subtitle: 'Program terminated abnormally during execution.',
    className: 'badge-error',
  },
  COMPILATION_ERROR: {
    label: 'COMPILATION ERROR',
    subtitle: 'Resolve the compiler errors below and retry.',
    className: 'badge-berry',
  },
  PENDING: {
    label: 'RUNNING',
    subtitle: 'Evaluating code...',
    className: 'badge-berry',
  },
};

function labelForCase(c: CaseResult, allCases: CaseResult[], mode: ExecutionMode): string {
  if (mode === 'custom') return 'Custom Output';
  if (!c.hidden) {
    const publicIndex = allCases.filter((item) => !item.hidden && item.index <= c.index).length;
    return `Case ${publicIndex}`;
  }
  const hiddenIndex = allCases.filter((item) => item.hidden && item.index <= c.index).length;
  return `Hidden ${hiddenIndex}`;
}

export function ExecutionResultsPanel({
  isRunning,
  runningLabel,
  result,
  lastMode,
  execError,
  customInputEcho,
}: ExecutionResultsPanelProps) {
  const [filter, setFilter] = useState<CaseFilter>('all');
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  useEffect(() => {
    setFilter('all');
    if (!result || result.cases.length === 0) {
      setSelectedIndex(null);
      return;
    }
    const firstFailed = result.cases.find((c) => !c.passed);
    setSelectedIndex((firstFailed ?? result.cases[0]).index);
  }, [result?.submissionId]);

  if (isRunning) {
    return (
      <div className="flex items-center gap-3 rounded-[4px] border border-edge-strong bg-obsidian px-4 py-4 text-sm text-softWhite">
        <Loader2 className="h-4 w-4 animate-spin text-cerulean-electric" strokeWidth={2} />
        <div>
          <div className="font-mono text-xs font-bold uppercase tracking-wider">{runningLabel}</div>
          <div className="text-xs text-mutedGrey">Executing inside isolated sandbox...</div>
        </div>
      </div>
    );
  }

  if (execError) return <ErrorBanner message={execError} />;

  if (!result) {
    return (
      <div className="rounded-[4px] border border-edge bg-jet p-4 font-mono text-xs text-mutedGrey">
        Click <strong>RUN</strong> for visible samples, <strong>RUN CUSTOM INPUT</strong> for arbitrary stdin, or{' '}
        <strong>SUBMIT</strong> for full hidden test evaluation.
      </div>
    );
  }

  const hasExpectedForCustom =
    lastMode === 'custom' &&
    Boolean(result.cases[0]?.expectedOutput && result.cases[0].expectedOutput.trim().length > 0);
  const isCustomNoExpected = lastMode === 'custom' && !hasExpectedForCustom && result.verdict === 'ACCEPTED';
  const meta = isCustomNoExpected
    ? { label: 'CUSTOM OUTPUT', subtitle: 'Execution finished cleanly.', className: 'badge-berry' }
    : VERDICT_META[result.verdict];

  const totalCount = result.totalTests;
  const passedCount = result.passedTests;
  const failedCount = Math.max(0, totalCount - passedCount);
  const memoryDisplay = result.memoryKb > 0 ? `${(result.memoryKb / 1024).toFixed(1)} MB` : 'N/A';

  const filteredCases = result.cases.filter((c) => {
    if (filter === 'passed') return c.passed;
    if (filter === 'failed') return !c.passed;
    if (filter === 'hidden') return c.hidden;
    return true;
  });

  const activeCase = filteredCases.find((c) => c.index === selectedIndex) ?? filteredCases[0] ?? null;
  const hiddenCount = result.cases.filter((c) => c.hidden).length;

  return (
    <div className="space-y-3">
      <div className={`rounded-[4px] px-4 py-3 ${meta.className}`}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-start gap-2.5">
            {isCustomNoExpected ? (
              <Terminal className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
            ) : result.verdict === 'ACCEPTED' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
            ) : result.verdict === 'TIME_LIMIT_EXCEEDED' || result.verdict === 'RUNTIME_ERROR' ? (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
            ) : (
              <XCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-sm font-bold tracking-wider">{meta.label}</span>
                {result.xpAwarded > 0 && (
                  <span className="border border-current px-1.5 py-0.5 font-mono text-[10px] font-bold">
                    +{result.xpAwarded} XP
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs opacity-85">{meta.subtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 font-mono text-xs tabular-nums">
            <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {result.runtimeMs} ms</span>
            <span className="inline-flex items-center gap-1"><Cpu className="h-3.5 w-3.5" /> {memoryDisplay}</span>
          </div>
        </div>

        {lastMode !== 'custom' && (
          <div className="mt-2.5 grid grid-cols-3 gap-2 border-t border-current/20 pt-2 font-mono text-xs tabular-nums">
            <div>TOTAL: <strong>{totalCount}</strong></div>
            <div>PASSED: <strong>{passedCount}</strong></div>
            <div>FAILED: <strong>{failedCount}</strong></div>
          </div>
        )}
      </div>

      {result.errorOutput && (
        <pre className="badge-error overflow-x-auto whitespace-pre-wrap rounded-[4px] p-3 font-mono text-xs">
          {result.errorOutput}
        </pre>
      )}

      {result.cases.length > 0 && lastMode !== 'custom' && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="ca-eyebrow">Test Cases</span>
            <div className="flex flex-wrap gap-1">
              {([
                { id: 'all', label: `ALL (${result.cases.length})` },
                { id: 'passed', label: `PASSED (${passedCount})` },
                { id: 'failed', label: `FAILED (${failedCount})` },
                ...(hiddenCount > 0 ? [{ id: 'hidden', label: `HIDDEN (${hiddenCount})` }] : []),
              ] as Array<{ id: CaseFilter; label: string }>).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`rounded-[3px] border px-2 py-0.5 font-mono text-[10px] font-bold ${
                    filter === f.id
                      ? 'border-cerulean-electric bg-cerulean-electric text-white'
                      : 'border-edge bg-jet text-mutedGrey hover:text-softWhite'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {filteredCases.map((c) => {
              const isSelected = activeCase?.index === c.index;
              return (
                <button
                  key={c.index}
                  type="button"
                  onClick={() => setSelectedIndex(c.index)}
                  className={`inline-flex items-center gap-1.5 rounded-[3px] border px-2.5 py-1 font-mono text-[11px] font-bold ${
                    isSelected
                      ? 'border-cerulean-electric bg-obsidian text-softWhite'
                      : 'border-edge bg-jet text-mutedGrey hover:text-softWhite'
                  }`}
                >
                  {c.hidden && <Lock className="h-3 w-3" />}
                  <span>{labelForCase(c, result.cases, lastMode)}</span>
                  {c.passed ? <CheckCircle2 className="h-3 w-3 text-softWhite" /> : <XCircle className="h-3 w-3 text-cerulean-electric" />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {activeCase && (
        <div className="space-y-2 rounded-[4px] border border-edge bg-jet p-3.5 font-mono text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-bold text-softWhite">
              {activeCase.hidden && <Lock className="h-3 w-3 text-cerulean-electric" />}
              {labelForCase(activeCase, result.cases, lastMode)}
            </span>
            <div className="flex items-center gap-2">
              <span className="tabular-nums text-mutedGrey">{activeCase.runtimeMs} ms</span>
              {!isCustomNoExpected && (
                <span className={`rounded-[3px] px-2 py-0.5 text-[10px] font-bold ${activeCase.passed ? 'badge-accepted' : 'badge-error'}`}>
                  {activeCase.passed ? 'PASSED' : 'FAILED'}
                </span>
              )}
            </div>
          </div>

          {activeCase.hidden ? (
            <p className="font-sans text-xs text-mutedGrey">
              Hidden test case data is protected server-side and never sent to the client.
            </p>
          ) : (
            <div className="space-y-2">
              <div>
                <div className="ca-eyebrow mb-0.5">Input</div>
                <pre className="overflow-x-auto whitespace-pre-wrap rounded-[3px] border border-edge bg-deep p-2 text-softWhite">
                  {lastMode === 'custom' ? customInputEcho : activeCase.input}
                </pre>
              </div>
              <div>
                <div className="ca-eyebrow mb-0.5">Output</div>
                <pre className={`overflow-x-auto whitespace-pre-wrap rounded-[3px] border border-edge bg-deep p-2 ${
                  activeCase.passed || isCustomNoExpected ? 'text-softWhite' : 'text-cerulean-electric'
                }`}>
                  {activeCase.actualOutput || '(no output)'}
                </pre>
              </div>
              {activeCase.expectedOutput && activeCase.expectedOutput.trim().length > 0 && (
                <div>
                  <div className="ca-eyebrow mb-0.5">Expected</div>
                  <pre className="overflow-x-auto whitespace-pre-wrap rounded-[3px] border border-edge bg-deep p-2 text-softWhite">
                    {activeCase.expectedOutput}
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
