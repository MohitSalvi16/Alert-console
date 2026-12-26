import { NO_FILTERS, SEVERITIES, SOURCES, STATUSES } from '../types'
import type { Filters } from '../types'

interface SelectProps<T extends string> {
  label: string
  value: T | ''
  options: readonly T[]
  onChange: (value: T | '') => void
}

function FilterSelect<T extends string>({ label, value, options, onChange }: SelectProps<T>) {
  return (
    <label className="filter">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value as T | '')}>
        <option value="">All</option>
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </label>
  )
}

interface Props {
  filters: Filters
  shown: number
  total: number
  onChange: (filters: Filters) => void
}

export function FilterBar({ filters, shown, total, onChange }: Props) {
  const hasFilters = Object.values(filters).some(Boolean)

  return (
    <section className="filter-bar" aria-label="Filters">
      <FilterSelect
        label="Status"
        value={filters.status}
        options={STATUSES}
        onChange={(status) => onChange({ ...filters, status })}
      />
      <FilterSelect
        label="Severity"
        value={filters.severity}
        options={SEVERITIES}
        onChange={(severity) => onChange({ ...filters, severity })}
      />
      <FilterSelect
        label="Source"
        value={filters.source}
        options={SOURCES}
        onChange={(source) => onChange({ ...filters, source })}
      />
      <button type="button" disabled={!hasFilters} onClick={() => onChange(NO_FILTERS)}>
        Clear filters
      </button>
      <p className="count" role="status">
        showing {shown} of {total}
      </p>
    </section>
  )
}
