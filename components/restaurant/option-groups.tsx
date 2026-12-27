'use client'

import type { PublicModifier, PublicProduct } from '@/lib/restaurant/types'

/** The choice after tapping `option`: single-choice groups switch, others toggle up to their limit. */
export function pickOption(product: PublicProduct, chosen: PublicModifier[], option: PublicModifier): PublicModifier[] {
  const group = product.product_modifier_groups.find((entry) => entry.product_modifiers.some((item) => item.id === option.id))
  if (!group) return chosen
  const inGroup = (modifier: PublicModifier) => group.product_modifiers.some((item) => item.id === modifier.id)
  const others = chosen.filter((modifier) => !inGroup(modifier))
  const current = chosen.filter(inGroup)

  if (current.some((modifier) => modifier.id === option.id)) {
    const isLastRequired = group.required && current.length <= Math.max(group.min_select, 1)
    return isLastRequired ? chosen : [...others, ...current.filter((modifier) => modifier.id !== option.id)]
  }
  if (group.max_select === 1) return [...others, option]
  return current.length < group.max_select ? [...chosen, option] : chosen
}

/** Portion sizes and extras of a dish, as native radio buttons and checkboxes. */
export default function OptionGroups({
  product,
  chosen,
  onChange,
  optionName,
  optionPrice,
}: {
  product: PublicProduct
  chosen: PublicModifier[]
  onChange: (next: PublicModifier[]) => void
  optionName: (name: string) => string
  /** What ordering with this option costs, or null to show no price. */
  optionPrice: (option: PublicModifier, single: boolean) => string | null
}) {
  return product.product_modifier_groups.map((group) => {
    const single = group.max_select === 1 && group.required
    return (
      <fieldset key={group.id} className="rm-options">
        <legend>{optionName(group.name)}</legend>
        {group.product_modifiers.map((option) => {
          const price = optionPrice(option, single)
          return (
            <label key={option.id} className="rm-option">
              <input
                type={single ? 'radio' : 'checkbox'}
                name={`option-${group.id}`}
                checked={chosen.some((modifier) => modifier.id === option.id)}
                onChange={() => onChange(pickOption(product, chosen, option))}
              />
              <span>{optionName(option.name)}</span>
              {price && <strong>{price}</strong>}
            </label>
          )
        })}
      </fieldset>
    )
  })
}
