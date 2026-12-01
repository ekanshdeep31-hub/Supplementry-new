import { Calendar, LogOut, User } from 'lucide-react';

interface StepHeaderProps {
  currentStep: number;
  totalSteps: number;
  isSubmitted?: boolean;
  hideStepProgress?: boolean;
  userEmail?: string | null;
  onSignOut?: () => void;
  isSigningOut?: boolean;
  onOpenProfile?: () => void;
  onOpenHistory?: () => void;
  canOpenHistory?: boolean;
}

export function StepHeader({
  currentStep,
  totalSteps,
  isSubmitted = false,
  hideStepProgress = false,
  userEmail,
  onSignOut,
  isSigningOut = false,
  onOpenProfile,
  onOpenHistory,
  canOpenHistory = false,
}: StepHeaderProps) {
  return (
    <header className="w-full border-b border-slate-200/80 bg-white/90 backdrop-blur-sm">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-8">
        <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-700 text-white"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-4.5 w-4.5"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 21c-4.5-2.2-7-6.2-7-10.5C5 6.4 8.1 3 12 3s7 3.4 7 7.5c0 4.3-2.5 8.3-7 10.5Z" />
              <path d="M9.5 14.5v-2.5" />
              <path d="M12 14.5v-4.5" />
              <path d="M14.5 14.5v-3.5" />
            </svg>
          </span>
          <div className="flex flex-col leading-tight">
            <span className="font-display text-lg font-semibold tracking-tight text-slate-900">
              Nutritionry
            </span>
            <span className="hidden text-[11px] font-medium text-slate-500 sm:block">
              Understand your nutrition. Track your progress.
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 sm:gap-5">
          {!hideStepProgress && (
            <div
              className="flex items-center gap-3.5 shrink-0"
              aria-label={`Step ${currentStep} of ${totalSteps}`}
            >
              <span className="text-xs font-medium text-slate-600 tabular-nums whitespace-nowrap">
                Step {currentStep} of {totalSteps}
                {isSubmitted ? ' · Saved' : ''}
              </span>
              <div
                className="flex items-center gap-1 sm:gap-1.5"
                role="progressbar"
                aria-valuenow={currentStep}
                aria-valuemin={1}
                aria-valuemax={totalSteps}
              >
                {Array.from({ length: totalSteps }, (_, index) => {
                  const stepNumber = index + 1;
                  const isActive = stepNumber <= currentStep;
                  return (
                    <span
                      key={stepNumber}
                      className={`h-1.5 w-3.5 sm:w-7 rounded-full transition-colors duration-200 ${
                        isActive ? 'bg-emerald-700' : 'bg-slate-200'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          )}

          {!hideStepProgress && (onOpenHistory || onOpenProfile) && (
            <nav aria-label="Quick navigation" className="flex items-center gap-2">
              {canOpenHistory && onOpenHistory && (
                <button
                  type="button"
                  onClick={onOpenHistory}
                  aria-current={currentStep === 4 ? 'page' : undefined}
                  className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 whitespace-nowrap cursor-pointer ${
                    currentStep === 4
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>History</span>
                </button>
              )}

              {onOpenProfile && (
                <button
                  type="button"
                  onClick={onOpenProfile}
                  aria-current={currentStep === 1 ? 'page' : undefined}
                  className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 whitespace-nowrap cursor-pointer ${
                    currentStep === 1
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <User className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Profile</span>
                </button>
              )}
            </nav>
          )}

          {userEmail && onSignOut && (
            <div className="flex items-center gap-2.5 border-l border-slate-200 pl-3 sm:pl-4">
              <span
                title={userEmail}
                className="hidden max-w-[180px] truncate text-xs font-medium text-slate-600 sm:inline"
              >
                {userEmail}
              </span>
              <button
                type="button"
                onClick={onSignOut}
                disabled={isSigningOut}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 disabled:opacity-60 whitespace-nowrap cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isSigningOut ? 'Signing out...' : 'Sign out'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

