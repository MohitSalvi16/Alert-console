import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { mockSave } from './data/mockSave'

const row = (id: string) => screen.getByRole('button', { name: id }).closest('tr')!
const panel = () => within(screen.getByRole('complementary', { name: 'Alert details' }))
const timeline = () => panel().getAllByRole('listitem').map((li) => li.textContent)
const bodyRows = () => screen.getAllByRole<HTMLTableRowElement>('row').slice(1)
const filter = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))

function openForm(id: string, note?: string) {
  fireEvent.click(row(id))
  fireEvent.click(panel().getByRole('button', { name: 'Resolve' }))
  if (note !== undefined) {
    fireEvent.change(panel().getByRole('textbox'), { target: { value: note } })
  }
}
const submit = () =>
  fireEvent.click(panel().getByRole('button', { name: 'Save resolution' }))

beforeEach(() => {
  vi.useFakeTimers()
})

describe('table and filters', () => {
  it('shows 60 alerts, newest first', () => {
    render(<App />)
    const times = bodyRows().map((r) => r.querySelector('time')!.dateTime)
    expect(times).toHaveLength(60)
    expect(times).toEqual([...times].sort().reverse())
  })

  it('combines filters with AND, updates the count, and clears', () => {
    render(<App />)
    filter('Severity', 'HIGH')
    filter('Status', 'OPEN')
    const rows = bodyRows()
    expect(rows.length).toBeGreaterThan(0)
    for (const r of rows) {
      expect(within(r).getByText('HIGH')).toBeInTheDocument()
      expect(within(r).getByText('OPEN')).toBeInTheDocument()
    }
    expect(screen.getByText(`showing ${rows.length} of 60`)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(screen.getByText('showing 60 of 60')).toBeInTheDocument()
    expect(bodyRows()).toHaveLength(60)
  })

  it('shows an empty state when nothing matches', async () => {
    render(<App />)
    // Resolve every alert in one narrow filter until none are left.
    filter('Status', 'ESCALATED')
    filter('Severity', 'HIGH')
    filter('Source', 'billing-svc')
    const ids = screen.getAllByRole('button', { name: /^AL-/ }).map((b) => b.textContent!)
    for (const id of ids) {
      openForm(id, 'done')
      submit()
      await wait(800)
    }
    expect(screen.getByText('No alerts match these filters')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.getByText('showing 0 of 60')).toBeInTheDocument()
  })
})

describe('detail panel', () => {
  it('highlights the clicked row and swaps content', () => {
    render(<App />)
    fireEvent.click(row('AL-042'))
    expect(row('AL-042')).toHaveClass('selected')
    expect(panel().getByRole('heading', { name: 'AL-042' })).toBeInTheDocument()
    expect(timeline()).toHaveLength(2)

    fireEvent.click(row('AL-001'))
    expect(row('AL-042')).not.toHaveClass('selected')
    expect(panel().getByRole('heading', { name: 'AL-001' })).toBeInTheDocument()
  })

  it('offers Resolve only for OPEN and ESCALATED alerts', () => {
    render(<App />)
    const seen = new Set<string>()
    for (const r of bodyRows()) {
      const status = r.cells[3].textContent!
      seen.add(status)
      fireEvent.click(r)
      const button = panel().queryByRole('button', { name: 'Resolve' })
      const resolvable = status === 'OPEN' || status === 'ESCALATED'
      expect(Boolean(button)).toBe(resolvable)
      expect(Boolean(within(r).queryByRole('button', { name: /^Resolve/ }))).toBe(resolvable)
    }
    expect(seen.size).toBe(4)
  })
})

describe('keyboard and row actions', () => {
  it('keeps one row in the Tab order and moves with arrow keys', () => {
    render(<App />)
    const ids = screen.getAllByRole('button', { name: /^AL-/ })
    expect(ids.filter((b) => b.tabIndex === 0)).toEqual([ids[0]])
    ids[0].focus()
    fireEvent.keyDown(ids[0], { key: 'ArrowDown' })
    expect(ids[1]).toHaveFocus()
    expect(ids.filter((b) => b.tabIndex === 0)).toEqual([ids[1]])
    fireEvent.keyDown(ids[1], { key: 'End' })
    expect(ids[59]).toHaveFocus()
    fireEvent.keyDown(ids[59], { key: 'ArrowDown' })
    expect(ids[59]).toHaveFocus()
  })

  it('opens the form from the row, and disables that button while saving', async () => {
    render(<App />)
    const button = screen.getByRole('button', { name: 'Resolve AL-042' })
    fireEvent.click(button)
    expect(panel().getByRole('heading', { name: 'AL-042' })).toBeInTheDocument()
    expect(panel().getByRole('textbox')).toHaveFocus()
    fireEvent.change(panel().getByRole('textbox'), { target: { value: 'done' } })
    submit()
    expect(button).toBeDisabled()
    await wait(800)
    expect(button).not.toBeInTheDocument()
  })
})

describe('resolve flow', () => {
  it.each(['', '   \n '])('blocks a blank note (%j) with an inline message', (note) => {
    const save = vi.fn(mockSave)
    render(<App save={save} />)
    openForm('AL-042', note)
    submit()
    expect(panel().getByRole('alert')).toHaveTextContent('Enter a note')
    expect(save).not.toHaveBeenCalled()
  })

  it('saves once, then updates the row and the panel together', async () => {
    const save = vi.fn(mockSave)
    render(<App save={save} />)
    openForm('AL-042', '  Restarted consumer ')
    const form = panel().getByRole('textbox').closest('form')!
    act(() => {
      form.requestSubmit()
      form.requestSubmit()
    })
    expect(save).toHaveBeenCalledTimes(1)
    expect(save).toHaveBeenCalledWith('AL-042', 'Restarted consumer', 0)

    await wait(799)
    expect(panel().getByRole('button', { name: 'Saving…' })).toBeDisabled()
    expect(within(row('AL-042')).getByText('ESCALATED')).toBeInTheDocument()

    await wait(1)
    expect(within(row('AL-042')).getByText('RESOLVED')).toBeInTheDocument()
    expect(timeline()).toHaveLength(3)
    expect(timeline()[2]).toMatch(/RESOLVED.*Restarted consumer/)
    expect(screen.getByText('AL-042 resolved')).toHaveAttribute('role', 'status')
    expect(panel().getByRole('heading', { name: 'AL-042' })).toHaveFocus()
    expect(panel().queryByRole('button', { name: 'Resolve' })).not.toBeInTheDocument()
  })

  it('keeps the pending update when filters and selection change mid-save', async () => {
    render(<App />)
    openForm('AL-042', 'Restarted consumer')
    submit()
    filter('Severity', 'LOW')
    expect(screen.queryByRole('button', { name: 'AL-042' })).not.toBeInTheDocument()
    expect(panel().getByText(/hidden by the current filters/)).toBeInTheDocument()
    fireEvent.click(bodyRows()[0])
    await wait(800)

    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
    fireEvent.click(row('AL-042'))
    expect(within(row('AL-042')).getByText('RESOLVED')).toBeInTheDocument()
    expect(timeline()[2]).toContain('Restarted consumer')
  })

  it('handles overlapping saves on two alerts', async () => {
    render(<App />)
    filter('Status', 'OPEN')
    const other = screen.getAllByRole('button', { name: /^AL-/ })[0].textContent!
    openForm(other, 'first')
    submit()
    filter('Status', '')
    await wait(400)
    openForm('AL-042', 'second')
    submit()
    await wait(400)
    expect(within(row(other)).getByText('RESOLVED')).toBeInTheDocument()
    expect(within(row('AL-042')).getByText('ESCALATED')).toBeInTheDocument()
    await wait(400)
    expect(within(row('AL-042')).getByText('RESOLVED')).toBeInTheDocument()
  })
})

describe('optimistic mode', () => {
  const enable = () => fireEvent.click(screen.getByRole('checkbox'))

  it('updates at once and stays resolved on success', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.2)
    render(<App />)
    enable()
    openForm('AL-042', 'Restarted consumer')
    submit()
    expect(within(row('AL-042')).getByText('RESOLVED')).toBeInTheDocument()
    expect(panel().getByText('Saving…')).toBeInTheDocument()
    await wait(800)
    expect(panel().queryByText('Saving…')).not.toBeInTheDocument()
    expect(timeline()).toHaveLength(3)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('rolls back, shows a toast, and keeps the note on failure', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.19)
    render(<App />)
    enable()
    openForm('AL-042', 'Restarted consumer')
    submit()
    fireEvent.click(row('AL-001'))
    await wait(800)

    expect(screen.getByRole('alert')).toHaveTextContent('Could not resolve AL-042')
    expect(within(row('AL-042')).getByText('ESCALATED')).toBeInTheDocument()
    fireEvent.click(row('AL-042'))
    expect(timeline()).toHaveLength(2)
    expect(panel().getByRole('textbox')).toHaveValue('Restarted consumer')

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('does not steal focus on rollback, and clears the toast on retry', async () => {
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.19)
    render(<App />)
    enable()
    openForm('AL-042', 'Restarted consumer')
    submit()
    screen.getByLabelText('Source').focus()
    await wait(800)
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.getByLabelText('Source')).toHaveFocus()

    random.mockReturnValue(0.5)
    submit()
    await wait(800)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(within(row('AL-042')).getByText('RESOLVED')).toBeInTheDocument()
  })
})
