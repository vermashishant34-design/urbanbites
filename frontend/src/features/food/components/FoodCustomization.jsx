import { cx } from '../../../lib/cx.js';

/**
 * Renders dish customization groups (size, spice level, add-ons) when the
 * dish data provides a `customizations` array.
 */
export function FoodCustomization({ customizations, selected, onChange }) {
  if (!Array.isArray(customizations) || customizations.length === 0) {
    return null;
  }

  const handleSingle = (groupId, optionId) => {
    onChange({ ...selected, [groupId]: optionId });
  };

  const handleMultiple = (groupId, optionId) => {
    const current = Array.isArray(selected[groupId]) ? selected[groupId] : [];
    const exists = current.includes(optionId);
    const next = exists ? current.filter((id) => id !== optionId) : [...current, optionId];
    onChange({ ...selected, [groupId]: next });
  };

  return (
    <div className="mt-6 space-y-4 border-t border-black/[0.06] pt-5">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-brand">
        Customize Your Dish
      </h2>

      {customizations.map((group) => (
        <div key={group.id} className="space-y-2">
          <p className="text-sm font-medium text-ink">{group.label}</p>
          <div className="flex flex-wrap gap-2">
            {(group.options || []).map((option) => {
              const isSelected =
                group.type === 'multiple'
                  ? Array.isArray(selected[group.id]) && selected[group.id].includes(option.id)
                  : selected[group.id] === option.id;

              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() =>
                    group.type === 'multiple'
                      ? handleMultiple(group.id, option.id)
                      : handleSingle(group.id, option.id)
                  }
                  className={cx(
                    'rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 sm:text-sm',
                    isSelected
                      ? 'bg-brand text-cream shadow-sm'
                      : 'border border-black/10 bg-white text-ink/80 hover:border-brand/40 hover:text-brand'
                  )}
                >
                  {option.label}
                  {option.priceDelta ? ` (+₹${option.priceDelta})` : ''}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

export default FoodCustomization;
