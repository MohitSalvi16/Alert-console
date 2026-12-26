import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

const STATUSES = ['', 'OPEN', 'ESCALATED', 'AUTO_CLOSED', 'RESOLVED']
const SEVERITIES = ['', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW']
const SOURCES = ['', 'tracking-svc', 'billing-svc', 'auth-svc']

const row = (page: Page, id: string) => page.locator('tbody tr').filter({ hasText: id })
const panel = (page: Page) => page.getByRole('complementary', { name: 'Alert details' })
const note = (page: Page) => page.getByLabel('Resolution note (required)')
const save = (page: Page) => panel(page).getByRole('button', { name: 'Save resolution' })
const readRows = (page: Page) =>
  page
    .locator('tbody tr')
    .evaluateAll((rows) =>
      (rows as HTMLTableRowElement[]).map((r) => [...r.cells].map((c) => c.textContent)),
    )

async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(violations).toEqual([])
}

let problems: string[]

test.beforeEach(async ({ page }) => {
  problems = []
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type())) problems.push(message.text())
  })
  await page.goto('/')
  await expect(page.locator('tbody tr')).toHaveCount(60)
})

test.afterEach(() => {
  expect(problems, 'console errors and warnings').toEqual([])
})

test('every filter combination shows the right rows and count', async ({ page }) => {
  const all = await readRows(page)
  for (const status of STATUSES) {
    await page.getByRole('combobox', { name: 'Status' }).selectOption(status)
    for (const severity of SEVERITIES) {
      await page.getByRole('combobox', { name: 'Severity' }).selectOption(severity)
      for (const source of SOURCES) {
        await page.getByRole('combobox', { name: 'Source' }).selectOption(source)
        const expected = all.filter(
          (r) =>
            (!status || r[3] === status) &&
            (!severity || r[2] === severity) &&
            (!source || r[1] === source),
        )
        await expect(page.locator('.count')).toHaveText(`showing ${expected.length} of 60`)
        expect(await readRows(page)).toEqual(expected)
        await expect(page.getByText('No alerts match these filters')).toHaveCount(
          expected.length ? 0 : 1,
        )
      }
    }
  }
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(page.locator('.count')).toHaveText('showing 60 of 60')
})

test('resolves an alert, blocking blank notes and double submits', async ({ page }) => {
  await row(page, 'AL-042').click()
  await expectAccessible(page)
  await panel(page).getByRole('button', { name: 'Resolve' }).click()
  await expect(note(page)).toBeFocused()

  await note(page).fill('   ')
  await save(page).click()
  await expect(panel(page).getByRole('alert')).toContainText('Enter a note')
  await expectAccessible(page)

  await note(page).fill('Restarted consumer')
  await save(page).dblclick()
  await expect(panel(page).getByRole('button', { name: 'Saving…' })).toBeDisabled()
  await expect(row(page, 'AL-042')).toContainText('RESOLVED')
  await expect(panel(page).getByRole('listitem')).toHaveCount(3)
  await expect(panel(page).getByRole('listitem').last()).toContainText('Restarted consumer')
  await expect(panel(page).getByRole('button', { name: 'Resolve' })).toHaveCount(0)
  await expect(page.getByText('AL-042 resolved')).toHaveRole('status')
  await expectAccessible(page)
})

test('keeps the update when filters change during a save', async ({ page }) => {
  await page.getByRole('button', { name: 'Resolve AL-042' }).click()
  await note(page).fill('Restarted consumer')
  await save(page).click()
  await page.getByRole('combobox', { name: 'Severity' }).selectOption('LOW')
  await expect(panel(page)).toContainText('hidden by the current filters')
  await expect(panel(page).getByRole('listitem')).toHaveCount(3)
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(row(page, 'AL-042')).toContainText('RESOLVED')
})

test('optimistic save rolls back on failure, and retry works', async ({ page }) => {
  await page.evaluate(() => (Math.random = () => 0.1))
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Resolve AL-042' }).click()
  await note(page).fill('Restarted consumer')
  await save(page).click()
  await expect(row(page, 'AL-042')).toContainText('RESOLVED', { timeout: 700 })

  const toast = page.locator('.toast')
  await expect(toast).toContainText('Could not resolve AL-042')
  await expect(row(page, 'AL-042')).toContainText('ESCALATED')
  await expect(note(page)).toHaveValue('Restarted consumer')
  await expectAccessible(page)

  await page.evaluate(() => (Math.random = () => 0.9))
  await save(page).click()
  await expect(page.getByText('AL-042 resolved')).toBeAttached()
  await expect(toast).toHaveCount(0)
  await expect(row(page, 'AL-042')).toContainText('RESOLVED')
})

test('works with the keyboard alone', async ({ page }) => {
  await page.getByRole('combobox', { name: 'Source' }).focus()
  await page.keyboard.press('Tab')
  const target = page.getByRole('button', { name: 'AL-042', exact: true })
  for (let i = 0; i < 60; i++) {
    if (await target.evaluate((el) => el === document.activeElement)) break
    await page.keyboard.press('ArrowDown')
  }
  await expect(target).toBeFocused()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await expect(panel(page).getByRole('button', { name: 'Resolve' })).toBeFocused()
  await page.keyboard.press('Enter')
  await page.keyboard.type('Restarted consumer')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(row(page, 'AL-042')).toContainText('RESOLVED')
  await expect(panel(page).getByRole('heading', { name: 'AL-042' })).toBeFocused()
})

test('fits small screens and brings the panel into view', async ({ page }) => {
  for (const width of [320, 768, 960]) {
    await page.setViewportSize({ width, height: 800 })
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true)
  }
  await page.setViewportSize({ width: 390, height: 800 })
  await page.getByRole('button', { name: 'AL-042', exact: true }).click()
  await expect(panel(page).getByRole('button', { name: 'Resolve' })).toBeInViewport()
  await expect(panel(page).getByRole('heading', { name: 'AL-042' })).toBeInViewport()
})

test('many failed saves share one toast that never blocks the form', async ({ page }) => {
  await page.evaluate(() => (Math.random = () => 0.1))
  await page.getByRole('checkbox').check()
  const buttons = page.locator('.row-resolve')
  const labels = await buttons.evaluateAll((all) =>
    all.slice(0, 10).map((b) => b.getAttribute('aria-label')!),
  )
  for (const name of labels) {
    await page.getByRole('button', { name }).click()
    await note(page).fill('done')
    await save(page).click()
    await expect(page.locator('.toast')).toContainText(name.replace('Resolve ', ''))
  }
  await expect(page.locator('.toast')).toHaveCount(1)

  await page.setViewportSize({ width: 390, height: 700 })
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await save(page).click({ timeout: 3000 })
  await expect(note(page)).toHaveCount(0)
})
