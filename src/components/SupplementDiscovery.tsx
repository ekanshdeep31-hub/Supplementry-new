import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Info,
  Search,
  X,
} from 'lucide-react';
import { DietaryAssessmentState } from '../types/dietary';
import { flattenDietaryEntries } from '../types/nutrients';
import { UserProfileFormValues } from '../types/profile';
import {
  DISCOVERY_NUTRIENTS,
  DiscoveryNutrientId,
  NutrientDetailInfo,
  getContextualNutrientHighlights,
} from '../types/supplements';
import { NutrientDetail } from './NutrientDetail';

interface SupplementDiscoveryProps {
  profile: UserProfileFormValues;
  typicalDietary: DietaryAssessmentState;
  onBackToDashboard: () => void;
  onContinueToVerification?: () => void;
}

function matchesSearch(nutrient: NutrientDetailInfo, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;

  return (
    nutrient.name.toLowerCase().includes(q) ||
    nutrient.shortTagline.toLowerCase().includes(q) ||
    nutrient.categoryLabel.toLowerCase().includes(q) ||
    nutrient.dietarySources.some((s) => s.toLowerCase().includes(q)) ||
    nutrient.supplementForms.some((f) => f.form.toLowerCase().includes(q)) ||
    nutrient.searchKeywords.some((k) => k.toLowerCase().includes(q))
  );
}

export function SupplementDiscovery({
  profile,
  typicalDietary,
  onBackToDashboard,
  onContinueToVerification,
}: SupplementDiscoveryProps) {
  const [selectedNutrientId, setSelectedNutrientId] =
    useState<DiscoveryNutrientId | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const selectedNutrient = useMemo(
    () =>
      DISCOVERY_NUTRIENTS.find((item) => item.id === selectedNutrientId) ??
      null,
    [selectedNutrientId]
  );

  const profileHighlights = useMemo(
    () => getContextualNutrientHighlights(profile, typicalDietary),
    [profile, typicalDietary]
  );

  const filteredNutrients = useMemo(
    () =>
      DISCOVERY_NUTRIENTS.filter((nutrient) =>
        matchesSearch(nutrient, searchQuery)
      ),
    [searchQuery]
  );

  const totalTypicalFoods = flattenDietaryEntries(typicalDietary).length;
  const isSearching = searchQuery.trim().length > 0;

  if (selectedNutrient) {
    return (
      <NutrientDetail
        nutrient={selectedNutrient}
        onBack={() => {
          setSelectedNutrientId(null);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    );
  }

  const openDetail = (id: DiscoveryNutrientId) => {
    setSelectedNutrientId(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-8">
      {/* Header & Search */}
      <div className="space-y-5 border-b border-slate-200/80 pb-6">
        <div className="space-y-2">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl text-balance">
            Supplement discovery
          </h1>
          <p className="text-base leading-relaxed text-slate-600">
            Explore nutrients, dietary food sources, absorption factors, and
            supplement considerations through evidence-conscious summaries.
          </p>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <label htmlFor="nutrient-search" className="sr-only">
            Search nutrients, food sources, or supplement forms
          </label>
          <input
            id="nutrient-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search nutrients, food sources, or forms (e.g., B12, dal, citrate, omega-3)..."
            className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 transition-colors hover:border-slate-300 focus-visible:border-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700/20"
          />
          {isSearching && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Educational & Non-Diagnostic Notice */}
      <section
        aria-label="Educational guidance notice"
        className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4 sm:p-5"
      >
        <div className="flex items-start gap-2.5">
          <Info
            className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
            aria-hidden="true"
          />
          <p className="text-xs leading-relaxed text-slate-700">
            <strong className="font-semibold text-slate-900">
              For education only—not medical advice:
            </strong>{' '}
            These guides do not diagnose deficiencies, recommend products, or
            suggest dosages, and not everyone needs supplements. Always consult a
            qualified healthcare professional before starting any supplement.
          </p>
        </div>
      </section>

      {/* SECTION 1: Explore based on your nutrition profile (hidden during active search to keep results focused) */}
      {!isSearching && (
        <section aria-labelledby="section-profile-discovery" className="space-y-4">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
            <div className="space-y-1">
              <h2
                id="section-profile-discovery"
                className="font-display text-lg font-semibold text-slate-900"
              >
                Explore based on your nutrition profile
              </h2>
              <p className="text-xs text-slate-600">
                Nutrients highlighted for learning context based on your dietary
                entries—not a deficiency diagnosis.
              </p>
            </div>

            <span className="text-xs text-slate-500 whitespace-nowrap">
              {profile.dietPreference
                ? `${profile.dietPreference} · `
                : ''}
              {totalTypicalFoods}{' '}
              {totalTypicalFoods === 1 ? 'food' : 'foods'} recorded
            </span>
          </div>

          {profileHighlights.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-5 text-sm text-slate-600">
              No typical-day food entries were found from Step 2. You can still
              browse all nutrients below, or return to Step 2 to record your
              usual meals.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {profileHighlights.map((item) => (
                <button
                  key={item.nutrient.id}
                  type="button"
                  onClick={() => openDetail(item.nutrient.id)}
                  className="group flex flex-col justify-between rounded-xl border border-emerald-200/90 bg-emerald-50/25 p-5 text-left transition-colors duration-150 hover:border-emerald-700 hover:bg-emerald-50/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 cursor-pointer"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="font-display text-base font-semibold text-slate-900 group-hover:text-emerald-950">
                        {item.nutrient.name}
                      </h3>
                      <span className="text-xs font-medium text-slate-500">
                        {item.nutrient.categoryLabel}
                      </span>
                    </div>

                    <p className="text-xs leading-relaxed text-slate-700">
                      {item.contextReason}
                    </p>

                    {item.matchedFoods.length > 0 && (
                      <p className="text-xs text-slate-500">
                        Recorded foods: {item.matchedFoods.join(', ')}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-emerald-700 group-hover:text-emerald-800">
                    <span>Explore this nutrient</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* SECTION 2: Explore all nutrients */}
      <section aria-labelledby="section-all-nutrients" className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <div className="space-y-1">
            <h2
              id="section-all-nutrients"
              className="font-display text-lg font-semibold text-slate-900"
            >
              {isSearching
                ? `Search results (${filteredNutrients.length})`
                : 'Explore all nutrients'}
            </h2>
            {!isSearching && (
              <p className="text-xs text-slate-600">
                Browse any nutrient independently to read about food sources,
                absorption, evidence, and safety.
              </p>
            )}
          </div>
        </div>

        {filteredNutrients.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-6 text-center space-y-3">
            <p className="text-sm font-medium text-slate-800">
              No nutrients matched &ldquo;{searchQuery}&rdquo;
            </p>
            <p className="text-xs text-slate-500">
              Try searching for Vitamin D, Vitamin B12, Iron, Calcium,
              Magnesium, or Omega-3.
            </p>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="inline-flex min-h-[38px] items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 cursor-pointer"
            >
              Clear search
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredNutrients.map((nutrient) => (
              <button
                key={nutrient.id}
                type="button"
                onClick={() => openDetail(nutrient.id)}
                className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors duration-150 hover:border-emerald-700 hover:bg-emerald-50/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 cursor-pointer"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-base font-semibold text-slate-900 group-hover:text-emerald-950">
                      {nutrient.name}
                    </h3>
                  </div>
                  <p className="text-xs font-medium text-slate-500">
                    {nutrient.categoryLabel}
                  </p>
                  <p className="text-xs leading-relaxed text-slate-600">
                    {nutrient.shortTagline}
                  </p>
                </div>

                <div className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-emerald-700 group-hover:text-emerald-800">
                  <span>Explore this nutrient</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Footer Navigation Back to Screen 3 */}
      <div className="flex flex-col-reverse gap-3 border-t border-slate-200/80 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={onBackToDashboard}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Nutritional Dashboard</span>
        </button>

        {onContinueToVerification ? (
          <button
            type="button"
            onClick={onContinueToVerification}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors duration-150 hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Continue to Product Verification</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : (
          <p className="text-xs text-slate-500">
            Your profile and dietary entries remain saved for this session.
          </p>
        )}
      </div>
    </div>
  );
}
