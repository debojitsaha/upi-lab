import { type Category } from '@/schema/ledger'

// fixed slots so a category keeps its colour whatever its rank; everything else folds into other
const mSlots: Partial<Record<Category, number>> = {
  rent: 1,
  p2p_transfer: 2,
  groceries: 3,
  shopping: 4,
  food_delivery: 5,
  travel: 6,
  investments: 7,
}

export const categorySlot = (category: Category) => mSlots[category] ?? null

export const categoryColor = (category: Category) => {
  const slot = categorySlot(category)
  return slot === null ? 'var(--cat-other)' : `var(--cat-${slot})`
}

export type Slice = { key: Category | 'other'; label: string; total: number; color: string }

// debit totals per slotted category, the rest summed into one Other slice, largest first
export const categorySlices = (totals: { category: Category; total: number }[]): Slice[] => {
  const slices: Slice[] = []
  let other = 0
  for (const { category, total } of totals) {
    if (categorySlot(category) === null) other += total
    else slices.push({ key: category, label: category.replaceAll('_', ' '), total, color: categoryColor(category) })
  }
  return other > 0
    ? [...slices, { key: 'other', label: 'other', total: other, color: 'var(--cat-other)' }]
    : slices
}
