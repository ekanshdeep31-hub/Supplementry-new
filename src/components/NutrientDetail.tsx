import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Info,
  ShieldAlert,
  Stethoscope,
} from 'lucide-react';
import { NutrientDetailInfo } from '../types/supplements';

interface NutrientDetailProps {
  nutrient: NutrientDetailInfo;
  onBack: () => void;
}

export function NutrientDetail({ nutrient, onBack }: NutrientDetailProps) {
  return (
    <div className="space-y-8">
      {/* Top Return Navigation */}
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 whitespace-nowrap cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Supplement Discovery</span>
        </button>

        <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
          {nutrient.categoryLabel}
        </span>
      </div>

      {/* Heading */}
      <div className="space-y-2 border-b border-slate-200/80 pb-6">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl text-balance">
          {nutrient.name}
        </h1>
        <p className="text-base leading-relaxed text-slate-600">
          {nutrient.shortTagline}
        </p>
      </div>

      {/* Prototype Educational Placeholder Notice */}
      <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4 text-xs leading-relaxed text-slate-700">
        <Info
          className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
          aria-hidden="true"
        />
        <p>
          <strong className="font-semibold text-slate-900">
            Educational overview:
          </strong>{' '}
          The summary below uses placeholder educational content for
          informational purposes only. It does not diagnose a deficiency,
          recommend a supplement, or suggest dosages.
        </p>
      </div>

      {/* 8 Structured Educational Sections */}
      <div className="divide-y divide-slate-200/80">
        {/* 1. What is this nutrient? */}
        <section className="pb-6 space-y-2">
          <h2 className="font-display text-base font-semibold text-slate-900">
            1. What is this nutrient?
          </h2>
          <p className="text-sm leading-relaxed text-slate-700">
            {nutrient.whatIsIt}
          </p>
        </section>

        {/* 2. Why is it important? */}
        <section className="py-6 space-y-2">
          <h2 className="font-display text-base font-semibold text-slate-900">
            2. Why is it important?
          </h2>
          <p className="text-sm leading-relaxed text-slate-700">
            {nutrient.whyImportant}
          </p>
        </section>

        {/* 3. Common dietary food sources */}
        <section className="py-6 space-y-2.5">
          <h2 className="font-display text-base font-semibold text-slate-900">
            3. Common dietary food sources
          </h2>
          <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-700">
            {nutrient.dietarySources.map((source) => (
              <li key={source}>{source}</li>
            ))}
          </ul>
        </section>

        {/* 4. Factors affecting absorption */}
        <section className="py-6 space-y-2.5">
          <h2 className="font-display text-base font-semibold text-slate-900">
            4. Factors affecting absorption
          </h2>
          <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-700">
            {nutrient.absorptionFactors.map((factor) => (
              <li key={factor}>{factor}</li>
            ))}
          </ul>
        </section>

        {/* 5. Overview of available supplement forms */}
        <section className="py-6 space-y-3">
          <div className="space-y-1">
            <h2 className="font-display text-base font-semibold text-slate-900">
              5. Overview of available supplement forms
            </h2>
            <p className="text-xs text-slate-500">
              Listed for educational awareness only—no product or dosage is
              recommended.
            </p>
          </div>
          <dl className="divide-y divide-slate-200/80 rounded-xl border border-slate-200 bg-slate-50/50">
            {nutrient.supplementForms.map((item) => (
              <div key={item.form} className="px-4 py-3.5 space-y-1">
                <dt className="text-sm font-semibold text-slate-900">
                  {item.form}
                </dt>
                <dd className="text-xs leading-relaxed text-slate-600">
                  {item.overview}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {/* 6. General evidence and limitations */}
        <section className="py-6 space-y-3">
          <div className="flex items-center gap-2">
            <BookOpen
              className="h-4 w-4 shrink-0 text-emerald-700"
              aria-hidden="true"
            />
            <h2 className="font-display text-base font-semibold text-slate-900">
              6. General evidence and limitations
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-1.5">
              <p className="text-xs font-semibold text-emerald-800">
                Established consensus
              </p>
              <p className="text-xs leading-relaxed text-slate-700">
                {nutrient.evidenceAndLimitations.established}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-1.5">
              <p className="text-xs font-semibold text-slate-700">
                Uncertain or limited evidence
              </p>
              <p className="text-xs leading-relaxed text-slate-600">
                {nutrient.evidenceAndLimitations.uncertainOrLimited}
              </p>
            </div>
          </div>
        </section>

        {/* 7. Safety considerations */}
        <section className="py-6 space-y-2.5">
          <div className="flex items-center gap-2">
            <ShieldAlert
              className="h-4 w-4 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <h2 className="font-display text-base font-semibold text-slate-900">
              7. Safety considerations
            </h2>
          </div>
          <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-700">
            {nutrient.safetyConsiderations.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </section>

        {/* 8. Potential medication interactions and professional advice */}
        <section className="pt-6 space-y-3">
          <div className="flex items-center gap-2">
            <Stethoscope
              className="h-4 w-4 shrink-0 text-emerald-700"
              aria-hidden="true"
            />
            <h2 className="font-display text-base font-semibold text-slate-900">
              8. Potential medication interactions and when to seek professional
              advice
            </h2>
          </div>
          <div className="rounded-xl border border-amber-200/80 bg-amber-50/40 p-4 space-y-2.5">
            <div className="flex items-start gap-2">
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <ul className="space-y-1.5 text-xs leading-relaxed text-slate-700">
                {nutrient.interactionsAndAdvice.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </div>

      {/* Bottom Back Navigation */}
      <div className="flex flex-col-reverse gap-3 border-t border-slate-200/80 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Supplement Discovery</span>
        </button>

        <p className="text-xs text-slate-500">
          Always discuss individual health or supplement questions with a
          qualified clinician.
        </p>
      </div>
    </div>
  );
}
