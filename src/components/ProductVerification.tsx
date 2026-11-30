import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Info,
  Plus,
  Search,
  X,
} from 'lucide-react';
import {
  PRODUCT_CATEGORIES,
  ProductCategory,
  SAMPLE_PRODUCTS,
  SampleSupplementProduct,
  VERIFICATION_STATUS_GUIDE,
} from '../types/products';
import { ProductComparison } from './ProductComparison';
import { ProductDetail, VerificationStatusLabel } from './ProductDetail';

interface ProductVerificationProps {
  comparedProductIds: string[];
  onChangeComparedIds: (nextIds: string[]) => void;
  onBackToDiscovery: () => void;
}

function matchesProductQuery(
  product: SampleSupplementProduct,
  query: string
): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;

  return (
    product.name.toLowerCase().includes(q) ||
    product.brand.toLowerCase().includes(q) ||
    product.category.toLowerCase().includes(q) ||
    product.supplementForm.toLowerCase().includes(q) ||
    product.ingredients.some((i) => i.toLowerCase().includes(q))
  );
}

export function ProductVerification({
  comparedProductIds,
  onChangeComparedIds,
  onBackToDiscovery,
}: ProductVerificationProps) {
  const [selectedCategory, setSelectedCategory] = useState<
    ProductCategory | 'All'
  >('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(
    null
  );
  const [compareLimitNotice, setCompareLimitNotice] = useState(false);

  const selectedProduct = useMemo(
    () => SAMPLE_PRODUCTS.find((p) => p.id === selectedProductId) ?? null,
    [selectedProductId]
  );

  const comparedProducts = useMemo(
    () =>
      comparedProductIds
        .map((id) => SAMPLE_PRODUCTS.find((p) => p.id === id))
        .filter((p): p is SampleSupplementProduct => Boolean(p)),
    [comparedProductIds]
  );

  const filteredProducts = useMemo(
    () =>
      SAMPLE_PRODUCTS.filter((product) => {
        const categoryMatch =
          selectedCategory === 'All' || product.category === selectedCategory;
        return categoryMatch && matchesProductQuery(product, searchQuery);
      }),
    [selectedCategory, searchQuery]
  );

  const handleToggleCompare = (productId: string) => {
    const exists = comparedProductIds.includes(productId);
    if (exists) {
      onChangeComparedIds(comparedProductIds.filter((id) => id !== productId));
      setCompareLimitNotice(false);
      return;
    }

    if (comparedProductIds.length >= 3) {
      setCompareLimitNotice(true);
      return;
    }

    onChangeComparedIds([...comparedProductIds, productId]);
    setCompareLimitNotice(false);
  };

  const openProductDetail = (productId: string) => {
    setSelectedProductId(productId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (selectedProduct) {
    return (
      <ProductDetail
        product={selectedProduct}
        isCompared={comparedProductIds.includes(selectedProduct.id)}
        canAddToCompare={comparedProductIds.length < 3}
        onToggleCompare={handleToggleCompare}
        onBack={() => {
          setSelectedProductId(null);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    );
  }

  return (
    <div className="space-y-8">
      {/* Header & Search */}
      <div className="space-y-5 border-b border-slate-200/80 pb-6">
        <div className="space-y-2">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl text-balance">
            Product verification &amp; comparison
          </h1>
          <p className="text-base leading-relaxed text-slate-600">
            Examine fictional sample supplement products, compare label details,
            and review how laboratory verification status is presented.
          </p>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <label htmlFor="product-search" className="sr-only">
            Search sample supplement products
          </label>
          <input
            id="product-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by product name, brand, nutrient, form, or ingredient..."
            className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 transition-colors hover:border-slate-300 focus-visible:border-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700/20"
          />
          {searchQuery.trim() && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear product search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Prototype & Verification Transparency Notice */}
      <section
        aria-label="Prototype product and verification notice"
        className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4 sm:p-5 space-y-3"
      >
        <div className="flex items-start gap-2.5">
          <Info
            className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
            aria-hidden="true"
          />
          <div className="space-y-1.5 text-xs leading-relaxed text-slate-700">
            <p>
              <strong className="font-semibold text-slate-900">
                Fictional sample products for demonstration:
              </strong>{' '}
              All products, prices, and brands shown below are fictional
              examples. Supplementry does not automatically recommend products,
              prescribe dosages, or claim products treat diseases.
            </p>
            <p className="text-slate-600">
              Laboratory testing of product quality does not establish clinical
              effectiveness or personal suitability. Always consult a qualified
              healthcare professional for individual guidance.
            </p>
          </div>
        </div>

        {/* 3 Verification Statuses Legend */}
        <div className="grid grid-cols-1 gap-2.5 border-t border-emerald-200/70 pt-3 sm:grid-cols-3">
          {VERIFICATION_STATUS_GUIDE.map((item) => (
            <div key={item.status} className="space-y-0.5">
              <VerificationStatusLabel status={item.status} />
              <p className="text-[11px] leading-relaxed text-slate-600">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 1: SUPPLEMENT CATEGORIES */}
      <section aria-labelledby="categories-heading" className="space-y-3">
        <div className="flex items-baseline justify-between gap-4">
          <h2
            id="categories-heading"
            className="font-display text-base font-semibold text-slate-900"
          >
            Browse by nutrient category
          </h2>
          <span className="text-xs text-slate-500 tabular-nums">
            Showing {filteredProducts.length} of {SAMPLE_PRODUCTS.length}{' '}
            sample products
          </span>
        </div>

        <div
          role="group"
          aria-label="Supplement category filters"
          className="flex flex-wrap gap-2"
        >
          <button
            type="button"
            onClick={() => setSelectedCategory('All')}
            aria-pressed={selectedCategory === 'All'}
            className={`min-h-[38px] rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 ${
              selectedCategory === 'All'
                ? 'border-emerald-700 bg-emerald-700 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
            }`}
          >
            All categories
          </button>

          {PRODUCT_CATEGORIES.map((category) => {
            const isSelected = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                aria-pressed={isSelected}
                className={`min-h-[38px] rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 ${
                  isSelected
                    ? 'border-emerald-700 bg-emerald-700 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>
      </section>

      {compareLimitNotice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs font-medium text-amber-900"
        >
          <span>
            You can compare up to 3 products at once. Remove a product from
            comparison below to add another.
          </span>
          <button
            type="button"
            onClick={() => setCompareLimitNotice(false)}
            aria-label="Dismiss notice"
            className="text-amber-800 hover:text-amber-950 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* SECTION 2: PRODUCT LISTING */}
      <section aria-labelledby="product-listing-heading" className="space-y-4">
        <h2
          id="product-listing-heading"
          className="font-display text-base font-semibold text-slate-900"
        >
          Sample supplement products
        </h2>

        {filteredProducts.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-6 text-center space-y-3">
            <p className="text-sm font-medium text-slate-800">
              No sample products match your current filter or search.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setSearchQuery('');
              }}
              className="inline-flex min-h-[38px] items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {filteredProducts.map((product) => {
              const isCompared = comparedProductIds.includes(product.id);
              return (
                <article
                  key={product.id}
                  onClick={() => openProductDetail(product.id)}
                  className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-colors duration-150 hover:border-emerald-700 cursor-pointer"
                >
                  <div className="space-y-3.5">
                    {/* Top Metadata */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <span className="text-xs font-medium text-slate-500">
                        {product.category}
                      </span>
                      <VerificationStatusLabel
                        status={product.labReport.verificationStatus}
                      />
                    </div>

                    {/* Product Name & Brand */}
                    <div className="space-y-1">
                      <h3 className="font-display text-base font-semibold text-slate-900 group-hover:text-emerald-950">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openProductDetail(product.id);
                          }}
                          className="text-left hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 rounded cursor-pointer"
                        >
                          {product.name}
                        </button>
                      </h3>
                      <p className="text-xs font-medium text-slate-600">
                        {product.brand}
                      </p>
                    </div>

                    {/* Product Specifications */}
                    <dl className="space-y-2 text-xs">
                      <div className="space-y-0.5">
                        <dt className="font-medium text-slate-500">
                          Supplement form
                        </dt>
                        <dd className="text-slate-800">
                          {product.supplementForm}
                        </dd>
                      </div>

                      <div className="space-y-0.5">
                        <dt className="font-medium text-slate-500">
                          Serving information
                        </dt>
                        <dd className="text-slate-700">
                          {product.servingInfo}
                        </dd>
                      </div>

                      <div className="space-y-0.5">
                        <dt className="font-medium text-slate-500">
                          Ingredients
                        </dt>
                        <dd className="text-slate-700 line-clamp-2">
                          {product.ingredients.join(' · ')}
                        </dd>
                      </div>

                      <div className="flex items-baseline justify-between gap-2 pt-1">
                        <dt className="font-medium text-slate-500">
                          Sample price (unverified)
                        </dt>
                        <dd className="text-sm font-semibold text-slate-900 tabular-nums">
                          ₹{product.samplePriceInr}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  {/* Card Actions */}
                  <div
                    className="mt-5 flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 pt-4"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => openProductDetail(product.id)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 whitespace-nowrap cursor-pointer"
                    >
                      <span>View product details</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleCompare(product.id)}
                      aria-pressed={isCompared}
                      className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 ${
                        isCompared
                          ? 'border-emerald-700 bg-emerald-50 text-emerald-950'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {isCompared ? (
                        <>
                          <Check
                            className="h-3.5 w-3.5 text-emerald-700"
                            aria-hidden="true"
                          />
                          <span>Compared</span>
                        </>
                      ) : (
                        <>
                          <Plus
                            className="h-3.5 w-3.5 text-emerald-700"
                            aria-hidden="true"
                          />
                          <span>Compare</span>
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* SECTION 5: PRODUCT COMPARISON */}
      <div className="space-y-3">
        {compareLimitNotice && (
          <div
            role="status"
            className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs font-medium text-amber-900"
          >
            <span>
              Maximum of 3 products reached. Remove one below to compare another
              product.
            </span>
            <button
              type="button"
              onClick={() => setCompareLimitNotice(false)}
              aria-label="Dismiss comparison limit notice"
              className="text-amber-800 hover:text-amber-950 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        <ProductComparison
          products={comparedProducts}
          onRemoveProduct={(id) => {
            onChangeComparedIds(
              comparedProductIds.filter((item) => item !== id)
            );
            setCompareLimitNotice(false);
          }}
          onClearAll={() => {
            onChangeComparedIds([]);
            setCompareLimitNotice(false);
          }}
          onViewProduct={openProductDetail}
        />
      </div>

      {/* Footer Navigation Back to Screen 4 */}
      <div className="flex flex-col-reverse gap-3 border-t border-slate-200/80 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={onBackToDiscovery}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Supplement Discovery</span>
        </button>

        <p className="text-xs text-slate-500">
          Informational prototype only — no checkout or purchasing enabled.
        </p>
      </div>
    </div>
  );
}
