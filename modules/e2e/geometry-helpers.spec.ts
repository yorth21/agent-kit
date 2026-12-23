import { expect, test } from "@playwright/test"
import {
  expectAlignedTops,
  expectInsideViewport,
  expectNoHorizontalOverflow,
  expectNotClipped,
} from "./support/geometry"

test("geometry helpers reject the known defects", async ({ page }) => {
  await page.setContent(`
    <style>body{margin:0}</style>
    <div id="row" style="display:flex;gap:8px;align-items:flex-start;width:400px">
      <div id="a" style="width:100px;height:40px"></div>
      <div id="b" style="width:100px;height:40px;margin-top:6px"></div>
    </div>
    <button id="host" style="width:60px;height:24px;overflow:hidden;position:relative">
      <span id="badge" style="position:absolute;right:-12px;top:0;width:20px;height:12px;display:block"></span>
    </button>
    <div id="wide" style="width:3000px;height:10px"></div>
    <div id="outside" style="position:absolute;left:-50px;top:0;width:20px;height:20px"></div>
  `)

  await expect(
    expectAlignedTops([page.locator("#a"), page.locator("#b")])
  ).rejects.toThrow()
  await expect(expectNotClipped(page.locator("#badge"))).rejects.toThrow()
  await expect(expectNoHorizontalOverflow(page)).rejects.toThrow()
  await expect(expectInsideViewport(page.locator("#outside"))).rejects.toThrow()
})
