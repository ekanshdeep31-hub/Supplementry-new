import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Clock,
  FileText,
  FlaskConical,
  Info,
  Plus,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import {
  SampleSupplementProduct,
  VerificationStatus,
} from '../types/products';

interface ProductDetailProps {
  product: SampleSupplementProduct;
  isCompared: boolean;
  canAddToCompare: boolean;
  onToggleCompare: (productId: string) => void;
  onBack: () => void;
}

export function VerificationStatusLabel({
  status,
}: {
  status: VerificationStatus;
}) {
  if (status === 'Independently verified') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
        <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Independently verified</span>
      </span>
    );
  }
  if (status === 'Evidence pending') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800">
        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Evidence pending</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
      <XCircle className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
      <span>Not verified</span>
    </span>
  );
}

export function ProductDetail({
  product,
  isCompared,
  canAddToCompare,
  onToggleCompare,
  onBack,
}: ProductDetailProps) {
  return (
    <div className="space-y-8">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 whitespace-nowrap cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to product list</span>
        </button>

        <div className="flex flex-col items-end gap-1">
          <button
            type="button"
            onClick={() => onToggleCompare(product.id)}
            disabled={!isCompared && !canAddToCompare}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 ${
              isCompared
                ? 'border-emerald-700 bg-emerald-50 text-emerald-950'
                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
            }`}
          >
            {isCompared ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                <span>Added to comparison</span>
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                <span>Compare product</span>
              </>
            )}
          </button>
          {!isCompared && !canAddToCompare && (
            <span className="text-[11px] text-amber-800">
              3 of 3 compared — remove one first
            </span>
          )}
        </div>
      </div>

      {/* Product Heading */}
      <div className="space-y-2 border-b border-slate-200/80 pb-6">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span>{product.category}</span>
          <span aria-hidden="true">·</span>
          <span>Fictional prototype listing</span>
          <span aria-hidden="true">·</span>
          <VerificationStatusLabel
            status={product.labReport.verificationStatus}
          />
        </div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl text-balance">
          {product.name}
        </h1>
        <p className="text-sm font-medium text-slate-700">
          Brand: {product.brand} · Sample price: ₹
          <span className="tabular-nums">{product.samplePriceInr}</span> (sample
          data)
        </p>
      </div>

      {/* Section 3: Product Details */}
      <div className="divide-y divide-slate-200/80">
        {/* Product Overview */}
        <section className="pb-6 space-y-2">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Product overview
          </h2>
          <p className="text-sm leading-relaxed text-slate-700">
            {product.overview}
          </p>
        </section>

        {/* Brand Information */}
        <section className="py-6 space-y-2">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Brand information
          </h2>
          <p className="text-sm font-medium text-slate-900">{product.brand}</p>
          <p className="text-sm leading-relaxed text-slate-600">
            {product.brandOverview}
          </p>
        </section>

        {/* Supplement Form & Serving Information */}
        <section className="py-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="space-y-1.5">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Supplement form
            </h2>
            <p className="text-sm leading-relaxed text-slate-700">
              {product.supplementForm}
            </p>
          </div>
          <div className="space-y-1.5">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Available serving information
            </h2>
            <p className="text-sm leading-relaxed text-slate-700">
              {product.servingInfo}
            </p>
            <p className="text-xs text-slate-500">
              Shown for label comparison only—not a personal dosage
              recommendation.
            </p>
          </div>
        </section>

        {/* Ingredients */}
        <section className="py-6 space-y-2.5">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Ingredients
          </h2>
          <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-700">
            {product.ingredients.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        {/* Manufacturer-Provided Claims */}
        <section className="py-6 space-y-3">
          <div className="space-y-1">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Manufacturer-provided claims
            </h2>
            <p className="text-xs text-slate-500">
              These statements represent unverified label or marketing claims
              attributed to the sample brand—not clinical evidence.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <ul className="space-y-1.5 text-xs leading-relaxed text-slate-700">
              {product.manufacturerClaims.map((claim) => (
                <li key={claim}>{claim}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* SECTION 4: DEDICATED LABORATORY REPORT VERIFICATION */}
        <section
          aria-labelledby="lab-verification-heading"
          className="py-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FlaskConical
                className="h-4.5 w-4.5 shrink-0 text-emerald-700"
                aria-hidden="true"
              />
              <h2
                id="lab-verification-heading"
                className="font-display text-base font-semibold text-slate-900"
              >
                Laboratory report verification
              </h2>
            </div>
            <VerificationStatusLabel
              status={product.labReport.verificationStatus}
            />
          </div>

          <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-200/80">
            <div className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-3 sm:gap-4">
              <span className="text-xs font-medium text-slate-500">
                Product name
              </span>
              <span className="text-xs font-semibold text-slate-900 sm:col-span-2">
                {product.name}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-3 sm:gap-4">
              <span className="text-xs font-medium text-slate-500">
                Batch number
              </span>
              <span className="text-xs text-slate-700 sm:col-span-2">
                {product.labReport.batchNumber}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-3 sm:gap-4">
              <span className="text-xs font-medium text-slate-500">
                Testing laboratory
              </span>
              <span className="text-xs text-slate-700 sm:col-span-2">
                {product.labReport.testingLaboratory}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-3 sm:gap-4">
              <span className="text-xs font-medium text-slate-500">
                Report date
              </span>
              <span className="text-xs text-slate-700 sm:col-span-2">
                {product.labReport.reportDate}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-3 sm:gap-4">
              <span className="text-xs font-medium text-slate-500">
                Testing parameters
              </span>
              <ul className="list-disc space-y-1 pl-4 text-xs text-slate-700 sm:col-span-2">
                {product.labReport.testingParameters.map((param) => (
                  <li key={param}>{param}</li>
                ))}
              </ul>
            </div>

            <div className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-3 sm:gap-4">
              <span className="text-xs font-medium text-slate-500">
                Test results
              </span>
              <span className="text-xs leading-relaxed text-slate-700 sm:col-span-2">
                {product.labReport.testResultsSummary}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-3 sm:gap-4">
              <span className="text-xs font-medium text-slate-500">
                Report reference
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-600 sm:col-span-2">
                <FileText className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                <span>{product.labReport.reportReference}</span>
              </span>
            </div>

            <div className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-3 sm:gap-4 bg-slate-50/60">
              <span className="text-xs font-medium text-slate-500">
                Verification status
              </span>
              <div className="space-y-1 sm:col-span-2">
                <VerificationStatusLabel
                  status={product.labReport.verificationStatus}
                />
                <p className="text-xs text-slate-600">
                  {product.labReport.statusExplanation}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4 text-xs leading-relaxed text-slate-700">
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
              aria-hidden="true"
            />
            <p>
              <strong className="font-semibold text-slate-900">
                Quality testing vs. clinical effectiveness:
              </strong>{' '}
              Laboratory testing of product quality (such as ingredient
              potency or contaminant screening) does not establish clinical
              effectiveness, safety for your medical history, or personal
              suitability.
            </p>
          </div>
        </section>

        {/* Safety Information and Limitations */}
        <section className="pt-6 space-y-3">
          <div className="flex items-center gap-2">
            <ShieldAlert
              className="h-4 w-4 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <h2 className="font-display text-base font-semibold text-slate-900">
              Safety information and limitations
            </h2>
          </div>
          <div className="rounded-xl border border-amber-200/80 bg-amber-50/40 p-4">
            <div className="flex items-start gap-2">
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <ul className="space-y-1.5 text-xs leading-relaxed text-slate-700">
                {product.safetyAndLimitations.map((item) => (
                  <li key={item}>{item}</li>
                ))}
                <li>
                  Consult a qualified doctor or pharmacist before starting any
                  supplement, especially if you take prescription medications or
                  manage a health condition.
                </li>
              </ul>
            </div>
          </div>
        </section>
      </div>

      {/* Bottom Back Action */}
      <div className="flex flex-col-reverse gap-3 border-t border-slate-200/80 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to product list</span>
        </button>

        <p className="text-xs text-slate-500">
          Fictional sample listing for informational comparison only.
        </p>
      </div>
    </div>
  );
}
