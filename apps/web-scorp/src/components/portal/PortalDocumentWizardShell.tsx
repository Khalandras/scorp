"use client";

import type { ReactNode } from "react";

export type PortalWizardStep<T extends string> = {
  id: T;
  label: string;
};

type Props<T extends string> = {
  steps: PortalWizardStep<T>[];
  activeStep: T;
  completedSteps: Set<T>;
  canOpen: (step: T) => boolean;
  onSelectStep?: (step: T) => void;
  readOnly?: boolean;
  banner?: ReactNode;
  children: ReactNode;
};

export function PortalDocumentWizardNav<T extends string>({
  steps,
  activeStep,
  completedSteps,
  canOpen,
  onSelectStep,
  readOnly = false,
  lockedTitle,
}: Omit<Props<T>, "banner" | "children"> & { lockedTitle?: string }) {
  return (
    <ol
      className="flex flex-nowrap gap-2 overflow-x-auto text-xs text-[var(--scorp-muted)] snap-x snap-mandatory no-scrollbar"
      aria-label="Étapes du document"
    >
      {steps.map((stepId, i) => {
        const isActive = stepId.id === activeStep;
        const isDone = completedSteps.has(stepId.id);
        const locked = !canOpen(stepId.id);
        const clickable = !readOnly && onSelectStep && !locked;

        return (
          <li key={stepId.id} className="flex shrink-0 snap-start items-center gap-2">
            <button
              type="button"
              disabled={!clickable}
              title={locked ? lockedTitle : undefined}
              onClick={() => clickable && onSelectStep(stepId.id)}
              className={`flex min-h-[38px] shrink-0 items-center gap-2 rounded border px-2 py-1 transition-colors ${
                isActive
                  ? "border-[var(--scorp-gold)] text-[var(--scorp-gold)]"
                  : isDone
                    ? "border-emerald-900/40 text-emerald-100"
                    : locked
                      ? "cursor-not-allowed border-[var(--scorp-border)] opacity-50"
                      : "border-[var(--scorp-border)] hover:border-[var(--scorp-gold)]/40"
              }`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] ${
                  isActive ? "border-[var(--scorp-gold)]" : ""
                }`}
              >
                {i + 1}
              </span>
              <span>{stepId.label}</span>
            </button>
            {i < steps.length - 1 ? (
              <span className="hidden text-[var(--scorp-border)] sm:inline" aria-hidden>
                →
              </span>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

export function PortalDocumentWizardShell<T extends string>({
  steps,
  activeStep,
  completedSteps,
  canOpen,
  onSelectStep,
  readOnly = false,
  banner,
  children,
}: Props<T>) {
  return (
    <div className="space-y-4">
      {banner}
      <PortalDocumentWizardNav
        steps={steps}
        activeStep={activeStep}
        completedSteps={completedSteps}
        canOpen={canOpen}
        onSelectStep={onSelectStep}
        readOnly={readOnly}
      />
      {children}
    </div>
  );
}