import { expect, test } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'

test.beforeEach(async ({ page }) => {
  page.on('pageerror', (error) => {
    throw error
  })
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
})

test('weather, audio and off-screen mute', async ({ page }) => {
  const sound = page.getByRole('button', { name: /^Sound (on|off)$/ })
  await expect(sound).toHaveAttribute('aria-pressed', 'false')
  await sound.click()
  await expect(sound).toHaveAttribute('aria-pressed', 'true')
  for (const weather of ['rain', 'snow', 'moon', 'sun']) {
    const button = page.locator('[data-mode="' + weather + '"]')
    await button.click()
    await expect(button).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.hero')).toHaveAttribute('data-weather', weather)
  }
  await page.getByRole('link', { name: 'View my work' }).click()
  await expect(page.locator('#work')).toBeInViewport()
  await page.getByRole('button', { name: 'Mute ambient sound' }).click()
  await expect(sound).toHaveAttribute('aria-pressed', 'false')
})

test('gallery preview, keyboard close, all exhibits and the heatmap slider', async ({ page }) => {
  await page.locator('nav a[href="#work"]').click()
  const dialog = page.getByRole('dialog')
  for (const [index, title] of ['AgentTrace', 'SkyLens', 'VisionInspect'].entries()) {
    const item = page.locator('.project').nth(index)
    await item.hover()
    await expect(page.locator('.print')).toHaveAccessibleName('View project — ' + title)
    await item.click()
    await expect(dialog).toHaveAccessibleName(title + '.')
    await expect(dialog.getByText('Source code')).toHaveAttribute('href', /^https:\/\/github.com\//)
    if (index < 2) {
      await dialog.locator('.screen-options button').last().click()
      await expect(dialog.locator('.case-figure img')).toHaveAttribute(
        'src',
        index === 0 ? '/work/evaluations.webp' : '/work/routes.webp',
      )
    } else {
      await dialog.getByRole('slider').focus()
      await page.keyboard.press('ArrowRight')
      await expect(dialog.getByRole('slider')).toHaveValue('46')
    }
    await expect
      .poll(() =>
        dialog.locator('img').evaluateAll((images) => images.every((image) => image.naturalWidth > 0)),
      )
      .toBe(true)
    await page.keyboard.press('Escape')
    await expect(dialog).not.toBeVisible()
    await expect(item).toBeFocused()
  }
})

test('skill groups, milestones and contact controls', async ({ page }) => {
  await page.getByText('Systems & tooling').click()
  await expect(page.locator('details[open]')).toHaveCount(1)
  await expect(page.locator('details[open]')).toContainText('Docker')
  await page.getByText('See the heatmap').click()
  await expect(page.getByRole('slider')).toBeVisible()
  await page.getByRole('button', { name: 'Close project' }).click()
  const email = page.getByRole('link', { name: 'Send a message', exact: true })
  await expect(email).toHaveAttribute('href', 'mailto:sbabbar8987@gmail.com')
  await expect(page.locator('#contact')).not.toContainText('@gmail.com')
  // Capture the outbound string without changing the machine's clipboard.
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (s: string) => {
          document.body.dataset.copied = s
        },
      },
    }),
  )
  await page.getByRole('button', { name: 'Copy email address' }).click()
  await expect(page.getByRole('status')).toHaveText('Copied')
  await expect(page.locator('body')).toHaveAttribute('data-copied', 'sbabbar8987@gmail.com')
  await page.getByText('Back to top').click()
  await expect(page.locator('#title')).toBeInViewport()
})

test('mobile menu is keyboard and touch accessible', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'Open navigation' }).click()
  await expect(page.getByRole('navigation')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('navigation')).not.toBeVisible()
  await page.getByRole('button', { name: 'Open navigation' }).click()
  await page.getByRole('link', { name: 'Journey' }).click()
  await expect(page.getByRole('navigation')).not.toBeVisible()
  await expect(page.locator('#journey-title')).toBeInViewport()
})

for (const [width, height] of [
  [320, 568],
  [390, 844],
  [600, 820],
  [768, 1024],
  [1024, 768],
  [1366, 768],
  [1920, 1080],
]) {
  test('responsive layout ' + width + ' × ' + height, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    const primary = page.locator('.hero .primary')
    await expect(primary).toBeInViewport()
    await expect(page.locator('.weather')).toBeInViewport()
    await primary.click()
    await page.locator('.project').last().click()
    await expect(page.locator('#case-study')).toBeVisible()
    await expect(page.getByRole('slider')).toBeVisible()
    await expect
      .poll(() =>
        page.evaluate(() => {
          const d = document.querySelector('dialog')!
          return d.scrollWidth <= d.clientWidth
        }),
      )
      .toBe(true)
  })
}

test('normal motion renders, navigation works without WebGL', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value: function (kind: string, opts: unknown) {
        if (kind === 'webgl') return null
        return Reflect.apply(original, this, [kind, opts])
      },
    })
  })
  await page.reload()
  await page.locator('[data-mode=moon]').click()
  await expect(page.locator('.scene')).not.toHaveClass(/ready/)
  await page.locator('.contact-link').click()
  await expect(page.locator('#contact-title')).toBeInViewport()
})

test('no duplicate IDs and automated accessibility checks across views', async ({ page }) => {
  const ids = await page.locator('[id]').evaluateAll((nodes) => nodes.map((node) => node.id))
  expect(new Set(ids).size).toBe(ids.length)
  async function audit() {
    const { violations } = await new AxeBuilder({ page }).analyze()
    expect(violations.map((issue) => [issue.id, issue.nodes.map((node) => node.target)])).toEqual([])
  }
  await audit()
  await page.locator('[data-mode=moon]').click()
  await audit()
  await page.setViewportSize({ width: 390, height: 844 })
  await audit()
  await page.locator('.project').last().click()
  await audit()
})
