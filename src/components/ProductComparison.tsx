import { Scale, X } from 'lucide-react';
import { SampleSupplementProduct } from '../types/products';
import { VerificationStatusLabel } from './ProductDetail';

interface ProductComparisonProps {
  products: SampleSupplementProduct[];
  onRemoveProduct: (productId: string) => void;
  onClearAll: () => void;
  onViewProduct: (productId: string) => void;
}

export function ProductComparison({
  products,
  onRemoveProduct,
  onClearAll,
  onViewProduct,
}: ProductComparisonProps) {
  if (products.length === 0) {
    return (
      <section
        aria-labelledby="comparison-section-heading"
        className="rounded-xl border border-slate-200 bg-slate-50/50 p-5 space-y-2"
      >
        <div className="flex items-center gap-2">
          <Scale className="h-4 w-4 text-emerald-700" aria-hidden="true" />
          <h2
            id="comparison-section-heading"
            className="font-display text-base font-semibold text-slate-900"
          >
            Product comparison (0 of 3 selected)
          </h2>
        </div>
        <p className="text-xs leading-relaxed text-slate-600">
          Select <strong>Compare</strong> on up to 3 products above to compare
          their brand, supplement form, ingredients, serving details, sample
          price, and laboratory verification status side by side.
        </p>
      </section>
    );
  }

  const rows: {
    label: string;
    values: string[];
    renderCell?: (product: SampleSupplementProduct) => React.ReactNode;
  }[] = [
    {
      label: 'Brand',
      values: products.map((p) => p.brand),
    },
    {
      label: 'Nutrient category',
      values: products.map((p) => p.category),
    },
    {
      label: 'Supplement form',
      values: products.map((p) => p.supplementForm),
    },
    {
      label: 'Ingredients',
      values: products.map((p) => p.ingredients.join('; ')),
      renderCell: (p) => (
        <ul className="list-disc space-y-1 pl-4 text-xs text-slate-700">
          {p.ingredients.map((ing) => (
            <li key={ing}>{ing}</li>
          ))}
        </ul>
      ),
    },
    {
      label: 'Serving information',
      values: products.map((p) => p.servingInfo),
    },
    {
      label: 'Price (sample data)',
      values: products.map((p) => `₹${p.samplePriceInr}`),
      renderCell: (p) => (
        <span className="font-semibold text-slate-900 tabular-nums">
          ₹{p.samplePriceInr}{' '}
          <span className="font-normal text-slate-500">(sample)</span>
        </span>
      ),
    },
    {
      label: 'Laboratory evidence status',
      values: products.map((p) => p.labReport.verificationStatus),
      renderCell: (p) => (
        <VerificationStatusLabel status={p.labReport.verificationStatus} />
      ),
    },
    {
      label: 'Available testing parameters',
      values: products.map((p) => p.labReport.testingParameters.join('; ')),
      renderCell: (p) => (
        <ul className="list-disc space-y-1 pl-4 text-xs text-slate-600">
          {p.labReport.testingParameters.map((param) => (
            <li key={param}>{param}</li>
          ))}
        </ul>
      ),
    },
  ];

  return (
    <section
      aria-labelledby="comparison-section-heading"
      className="space-y-4 rounded-xl border border-emerald-200/90 bg-emerald-50/25 p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Scale className="h-4 w-4 text-emerald-700" aria-hidden="true" />
            <h2
              id="comparison-section-heading"
              className="font-display text-base font-semibold text-slate-900 sm:text-lg"
            >
              Product comparison ({products.length} of 3 selected)
            </h2>
          </div>
          <p className="text-xs text-slate-600">
            Highlights factual label and laboratory evidence differences only—no
            product is declared medically superior.
          </p>
        </div>

        <button
          type="button"
          onClick={onClearAll}
          className="inline-flex min-h-[36px] items-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 cursor-pointer"
        >
          Clear comparison
        </button>
      </div>

      {products.length === 1 && (
        <p className="text-xs font-medium text-emerald-800">
          Select 1 or 2 more products above to compare attributes side by side.
        </p>
      )}

      {/* Responsive Side-by-Side Comparison Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[600px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80">
              <th
                scope="col"
                className="w-44 px-4 py-3 font-semibold text-slate-600 align-top"
              >
                Attribute
              </th>
              {products.map((product) => (
                <th
                  key={product.id}
                  scope="col"
                  className="px-4 py-3 font-semibold text-slate-900 align-top"
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onViewProduct(product.id)}
                      className="text-left font-display text-sm font-semibold text-emerald-900 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 rounded cursor-pointer"
                    >
                      {product.name}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveProduct(product.id)}
                      aria-label={`Remove ${product.name} from comparison`}
                      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-200/80">
            {rows.map((row) => {
              const hasDifference =
                products.length > 1 && new Set(row.values).size > 1;
              return (
                <tr
                  key={row.label}
                  className={hasDifference ? 'bg-emerald-50/20' : 'bg-white'}
                >
                  <th
                    scope="row"
                    className="px-4 py-3 font-medium text-slate-700 align-top"
                  >
                    <div className="space-y-0.5">
                      <span>{row.label}</span>
                      {hasDifference && (
                        <span className="block text-[11px] font-normal text-emerald-800">
                          Differs
                        </span>
                      )}
                    </div>
                  </th>
                  {products.map((product, colIndex) => (
                    <td
                      key={product.id}
                      className="px-4 py-3 text-slate-700 align-top leading-relaxed"
                    >
                      {row.renderCell
                        ? row.renderCell(product)
                        : row.values[colIndex]}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
