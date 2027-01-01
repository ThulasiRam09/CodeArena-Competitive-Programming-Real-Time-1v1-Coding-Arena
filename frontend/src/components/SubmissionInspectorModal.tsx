import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Check, Clock, Copy, Cpu, ExternalLink, X } from 'lucide-react';
import { apiRequest } from '../services/api';
import type { SubmissionDetail } from '../types/domain';
import { ErrorBanner, LoadingSkeleton } from './ui/StateViews';

interface SubmissionInspectorModalProps {
  submissionId: string | null;
  onClose: () => void;
}

export function SubmissionInspectorModal({ submissionId, onClose }: SubmissionInspectorModalProps) {
  const [copied, setCopied] = useState(false);

  const detailQ = useQuery({
    queryKey: ['submission-detail', submissionId],
    queryFn: () => apiRequest<SubmissionDetail>(`/submissions/${submissionId}`),
    enabled: Boolean(submissionId),
  });

  if (!submissionId) return null;

  const sub = detailQ.data;

  const copyCode = () => {
    if (!sub) return;
    navigator.clipboard.writeText(sub.sourceCode);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="surface-card flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden shadow-cyber"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-edge bg-jet px-5 py-3.5">
          <div className="min-w-0">
            <h2 className="truncate font-display text-lg font-bold text-softWhite">
              {sub ? `#${sub.problemNumber} ${sub.problemTitle}` : 'Inspecting Submission'}
            </h2>
            {sub && (
              <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-xs text-mutedGrey">
                <span
                  className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                    sub.verdict === 'ACCEPTED' ? 'badge-accepted' : 'badge-error'
                  }`}
                >
                  {sub.verdict}
                </span>
                <span>{sub.language}</span>
                <span>
                  {sub.passedTests}/{sub.totalTests} passed
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" /> {sub.runtimeMs} ms
                </span>
                <span className="inline-flex items-center gap-1">
                  <Cpu className="h-3 w-3" /> {sub.memoryKb > 0 ? `${(sub.memoryKb / 1024).toFixed(1)} MB` : 'N/A'}
                </span>
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            {sub && (
              <>
                <button type="button" onClick={copyCode} className="btn-secondary px-3 py-1.5 text-xs">
                  {copied ? <Check className="h-3.5 w-3.5 text-neonRose" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
                <Link to={`/problems/${sub.problemSlug}`} onClick={onClose} className="btn-primary px-3 py-1.5 text-xs">
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open Problem
                </Link>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="rounded-lg border border-edge-strong bg-deep p-1.5 text-mutedGrey hover:border-neonRose hover:text-softWhite"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          {detailQ.isLoading && <LoadingSkeleton rows={6} />}
          {detailQ.isError && <ErrorBanner message="Could not load submission details." onRetry={() => detailQ.refetch()} />}
          {sub && (
            <>
              {sub.errorOutput && (
                <div>
                  <div className="mb-1 font-mono text-[10px] font-bold uppercase tracking-widest text-neonRose">
                    Error / Diagnostic Output
                  </div>
                  <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg border border-neonRose/35 bg-neonRose-dim p-3 font-mono text-xs text-softWhite">
                    {sub.errorOutput}
                  </pre>
                </div>
              )}
              <div>
                <div className="mb-1 font-mono text-[10px] font-bold uppercase tracking-widest text-mutedGrey">
                  Submitted Source Code ({sub.language})
                </div>
                <pre className="overflow-x-auto rounded-lg border border-edge bg-jet p-4 font-mono text-xs leading-relaxed text-softWhite">
                  <code>{sub.sourceCode}</code>
                </pre>
              </div>
              <div className="font-mono text-[11px] text-mutedGrey">
                Submitted at {new Date(sub.submittedAt).toLocaleString()}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
