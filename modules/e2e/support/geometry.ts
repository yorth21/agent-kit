import { expect, type Locator, type Page } from "@playwright/test"

const TOLERANCE = 1

export async function expectNoHorizontalOverflow(page: Page) {
  const metrics = await page.evaluate(() => ({
    documentScrollWidth: document.documentElement.scrollWidth,
    documentClientWidth: document.documentElement.clientWidth,
    bodyScrollWidth: document.body.scrollWidth,
    bodyClientWidth: document.body.clientWidth,
  }))
  expect(
    metrics.documentScrollWidth,
    "document must not scroll horizontally"
  ).toBeLessThanOrEqual(metrics.documentClientWidth)
  expect(
    metrics.bodyScrollWidth,
    "body must not scroll horizontally"
  ).toBeLessThanOrEqual(metrics.bodyClientWidth)
}

export async function expectAlignedTops(
  locators: Locator[],
  tolerance = TOLERANCE
) {
  expect(locators.length, "at least two locators are required").toBeGreaterThan(
    1
  )
  const tops: number[] = []
  for (const locator of locators) {
    const box = await locator.boundingBox()
    expect(box, "element must be rendered").not.toBeNull()
    tops.push(box?.y ?? Number.NaN)
  }
  const reference = tops[0]
  for (const top of tops) {
    expect(
      Math.abs(top - reference),
      `tops must match within ${tolerance}px: ${tops.join(", ")}`
    ).toBeLessThanOrEqual(tolerance)
  }
}

export async function expectEqualHeights(
  locators: Locator[],
  tolerance = TOLERANCE
) {
  expect(locators.length, "at least two locators are required").toBeGreaterThan(
    1
  )
  const heights: number[] = []
  for (const locator of locators) {
    const box = await locator.boundingBox()
    expect(box, "element must be rendered").not.toBeNull()
    heights.push(box?.height ?? Number.NaN)
  }
  const reference = heights[0]
  for (const height of heights) {
    expect(
      Math.abs(height - reference),
      `heights must match within ${tolerance}px: ${heights.join(", ")}`
    ).toBeLessThanOrEqual(tolerance)
  }
}

export async function expectInsideViewport(locator: Locator) {
  const page = locator.page()
  const viewport = page.viewportSize()
  expect(viewport, "viewport size must be known").not.toBeNull()
  const box = await locator.boundingBox()
  expect(box, "element must be rendered").not.toBeNull()
  if (!box || !viewport) {
    return
  }
  expect(box.x, "left edge inside viewport").toBeGreaterThanOrEqual(-TOLERANCE)
  expect(box.y, "top edge inside viewport").toBeGreaterThanOrEqual(-TOLERANCE)
  expect(box.x + box.width, "right edge inside viewport").toBeLessThanOrEqual(
    viewport.width + TOLERANCE
  )
  expect(box.y + box.height, "bottom edge inside viewport").toBeLessThanOrEqual(
    viewport.height + TOLERANCE
  )
}

export async function expectNotClipped(locator: Locator) {
  const result = await locator.evaluate((element, tolerance) => {
    const rect = element.getBoundingClientRect()
    const problems: string[] = []
    if (rect.width === 0 || rect.height === 0) {
      problems.push("element has no visible size")
    }
    const style = getComputedStyle(element)
    const clipsOwnContent = (value: string) => value !== "visible"
    if (
      clipsOwnContent(style.overflowX) &&
      element.scrollWidth > element.clientWidth + tolerance
    ) {
      problems.push(
        `content wider than box: ${element.scrollWidth} > ${element.clientWidth}`
      )
    }
    if (
      clipsOwnContent(style.overflowY) &&
      element.scrollHeight > element.clientHeight + tolerance
    ) {
      problems.push(
        `content taller than box: ${element.scrollHeight} > ${element.clientHeight}`
      )
    }
    let ancestor = element.parentElement
    while (ancestor) {
      const ancestorStyle = getComputedStyle(ancestor)
      const clipsX = clipsOwnContent(ancestorStyle.overflowX)
      const clipsY = clipsOwnContent(ancestorStyle.overflowY)
      if (clipsX || clipsY) {
        const bounds = ancestor.getBoundingClientRect()
        if (clipsX && rect.left < bounds.left - tolerance) {
          problems.push(`cut off on the left by <${ancestor.tagName}>`)
        }
        if (clipsX && rect.right > bounds.right + tolerance) {
          problems.push(`cut off on the right by <${ancestor.tagName}>`)
        }
        if (clipsY && rect.top < bounds.top - tolerance) {
          problems.push(`cut off on the top by <${ancestor.tagName}>`)
        }
        if (clipsY && rect.bottom > bounds.bottom + tolerance) {
          problems.push(`cut off on the bottom by <${ancestor.tagName}>`)
        }
      }
      ancestor = ancestor.parentElement
    }
    return problems
  }, TOLERANCE)
  expect(result, "element must not be clipped").toEqual([])
}

export async function expectAlignedLefts(
  locators: Locator[],
  tolerance = TOLERANCE
) {
  expect(locators.length, "at least two locators are required").toBeGreaterThan(
    1
  )
  const lefts: number[] = []
  for (const locator of locators) {
    const box = await locator.boundingBox()
    expect(box, "element must be rendered").not.toBeNull()
    lefts.push(box?.x ?? Number.NaN)
  }
  const reference = lefts[0]
  for (const left of lefts) {
    expect(
      Math.abs(left - reference),
      `left edges must match within ${tolerance}px: ${lefts.join(", ")}`
    ).toBeLessThanOrEqual(tolerance)
  }
}

export async function expectEqualWidths(
  locators: Locator[],
  tolerance = TOLERANCE
) {
  expect(locators.length, "at least two locators are required").toBeGreaterThan(
    1
  )
  const widths: number[] = []
  for (const locator of locators) {
    const box = await locator.boundingBox()
    expect(box, "element must be rendered").not.toBeNull()
    widths.push(box?.width ?? Number.NaN)
  }
  const reference = widths[0]
  for (const width of widths) {
    expect(
      Math.abs(width - reference),
      `widths must match within ${tolerance}px: ${widths.join(", ")}`
    ).toBeLessThanOrEqual(tolerance)
  }
}

export async function expectCenteredHorizontally(
  locator: Locator,
  tolerance = TOLERANCE
) {
  const page = locator.page()
  const viewport = page.viewportSize()
  expect(viewport, "viewport size must be known").not.toBeNull()
  const box = await locator.boundingBox()
  expect(box, "element must be rendered").not.toBeNull()
  if (!box || !viewport) {
    return
  }
  const center = box.x + box.width / 2
  expect(
    Math.abs(center - viewport.width / 2),
    `horizontal center ${center} must match viewport center ${viewport.width / 2} within ${tolerance}px`
  ).toBeLessThanOrEqual(tolerance)
}

export async function expectContains(outer: Locator, inner: Locator) {
  const outerBox = await outer.boundingBox()
  const innerBox = await inner.boundingBox()
  expect(outerBox, "outer element must be rendered").not.toBeNull()
  expect(innerBox, "inner element must be rendered").not.toBeNull()
  if (!outerBox || !innerBox) {
    return
  }
  expect(innerBox.x, "inner left inside outer").toBeGreaterThanOrEqual(
    outerBox.x - TOLERANCE
  )
  expect(innerBox.y, "inner top inside outer").toBeGreaterThanOrEqual(
    outerBox.y - TOLERANCE
  )
  expect(
    innerBox.x + innerBox.width,
    "inner right inside outer"
  ).toBeLessThanOrEqual(outerBox.x + outerBox.width + TOLERANCE)
  expect(
    innerBox.y + innerBox.height,
    "inner bottom inside outer"
  ).toBeLessThanOrEqual(outerBox.y + outerBox.height + TOLERANCE)
}

export async function expectAlignedMiddles(
  locators: Locator[],
  tolerance = TOLERANCE
) {
  expect(locators.length, "at least two locators are required").toBeGreaterThan(
    1
  )
  const middles: number[] = []
  for (const locator of locators) {
    const box = await locator.boundingBox()
    expect(box, "element must be rendered").not.toBeNull()
    middles.push((box?.y ?? Number.NaN) + (box?.height ?? Number.NaN) / 2)
  }
  const reference = middles[0]
  for (const middle of middles) {
    expect(
      Math.abs(middle - reference),
      `vertical centers must match within ${tolerance}px: ${middles.join(", ")}`
    ).toBeLessThanOrEqual(tolerance)
  }
}
