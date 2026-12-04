import { ArrowUpDown, Search, X } from 'lucide-react';

import { cx } from '../../../lib/cx.js';
import { DIETARY_FILTERS, MENU_CATEGORIES, SORT_OPTIONS } from '../data/menuData.js';

/**
 * Search, category pills, Veg/Non-Veg filter, and sort controls for the Menu page.
 */
export function MenuFiltersBar({
  search,
  onSearchChange,
  category,
  onCategoryChange,
  categories = MENU_CATEGORIES,
  dietary,
  onDietaryChange,
  sortBy,
  onSortChange,
  resultCount,
}) {
  return (
    <div className="space-y-4">
      {/* Search + Dietary + Sort */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
        {/* Search */}
        <div className="relative flex-1 lg:max-w-md">
          <label htmlFor="menu-search" className="sr-only">
            Search dishes
          </label>
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            id="menu-search"
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search dishes by name or ingredient..."
            className="w-full rounded-full border border-black/10 bg-white py-2.5 pl-11 pr-10 text-sm text-ink shadow-sm transition-colors placeholder:text-ink-muted/70 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 2xl:text-[15px]"
          />
          {search ? (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-black/5 hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        {/* Dietary + Sort controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-start lg:justify-end">
          <div
            role="group"
            aria-label="Dietary preference"
            className="inline-flex items-center rounded-full border border-black/10 bg-white p-1 shadow-sm"
          >
            {DIETARY_FILTERS.map((item) => {
              const active = dietary === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onDietaryChange(item.id)}
                  aria-pressed={active}
                  className={cx(
                    'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 sm:text-sm',
                    active ? 'bg-brand text-cream shadow-sm' : 'text-ink/75 hover:text-brand'
                  )}
                >
                  {item.id === 'veg' ? (
                    <span
                      className={cx(
                        'h-2 w-2 rounded-full',
                        active ? 'bg-emerald-300' : 'bg-emerald-600'
                      )}
                      aria-hidden="true"
                    />
                  ) : null}
                  {item.id === 'non-veg' ? (
                    <span
                      className={cx(
                        'h-2 w-2 rounded-full',
                        active ? 'bg-amber-300' : 'bg-red-600'
                      )}
                      aria-hidden="true"
                    />
                  ) : null}
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="relative inline-flex items-center">
            <label htmlFor="menu-sort" className="sr-only">
              Sort dishes
            </label>
            <ArrowUpDown
              className="pointer-events-none absolute left-3.5 h-4 w-4 text-brand"
              aria-hidden="true"
            />
            <select
              id="menu-sort"
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value)}
              className="appearance-none rounded-full border border-black/10 bg-white py-2 pl-9 pr-8 text-xs font-semibold text-ink shadow-sm transition-colors focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 sm:text-sm"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.id} value={option.id}>
                  Sort: {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Category navigation pills + count */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <nav
          aria-label="Menu categories"
          className="-mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:flex-wrap md:overflow-visible md:pb-0"
        >
          {categories.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onCategoryChange(cat.id)}
                aria-pressed={active}
                className={cx(
                  'shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-all duration-200 sm:text-sm',
                  active
                    ? 'bg-brand text-cream shadow-md shadow-brand/20'
                    : 'border border-black/10 bg-white text-ink/80 hover:border-brand/40 hover:text-brand'
                )}
              >
                {cat.label}
              </button>
            );
          })}
        </nav>

        <p className="shrink-0 text-xs font-medium text-ink-muted sm:text-sm" aria-live="polite">
          {resultCount} {resultCount === 1 ? 'dish' : 'dishes'}
        </p>
      </div>
    </div>
  );
}

export default MenuFiltersBar;
