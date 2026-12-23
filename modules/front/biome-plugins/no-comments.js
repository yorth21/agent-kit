import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin"

const message =
  "No code comments. Rename or extract so the code explains itself, and enforce a real constraint with a lint rule, a type or a test."

function reportPieces(pieces) {
  for (const piece of pieces) {
    registerDiagnostic(piece, "error", message)
  }
}

function visit(node) {
  for (const child of node.childrenWithTokens()) {
    if (child.leadingComments) {
      reportPieces(child.leadingComments())
      reportPieces(child.trailingComments())
    } else {
      visit(child)
    }
  }
}

export default defineRule({
  query: ast("JS_MODULE"),
  run(root) {
    visit(root)
  },
})
