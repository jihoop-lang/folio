// Optional post-pass. Expand only the nodes emitted by math_span.
// KaTeX supplies both selectable HTML and a MathML accessibility tree.
const fs = require('node:fs')
const path = require('node:path')
const katex = require('./public/folio/katex/katex.min.js')
const root = process.argv[2]
if (!root) throw Error('usage: node runtime/typeset.cjs DIST')
const entities = {'&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'"}
const formula = /<(div|span) class="folio-math" data-display="(true|false)">([^<]*)<\/\1>/g
let count = 0
function visit(dir) {
  for (const item of fs.readdirSync(dir, {withFileTypes: true})) {
    const file = path.join(dir, item.name)
    if (item.isDirectory()) visit(file)
    if (!item.isFile() || !file.endsWith('.html')) continue
    const original = fs.readFileSync(file, 'utf8')
    const result = original.replace(formula, (node, tag, display, text) => {
      const tex = text.replace(/&(?:amp|lt|gt|quot|#39);/g, entity => entities[entity])
      try {
        const html = katex.renderToString(tex, {displayMode: display === 'true', throwOnError: true, trust: false})
        count++
        return '<' + tag + ' class="folio-math">' + html + '</' + tag + '>'
      } catch (error) {
        throw Error(file + ' ' + error.message)
      }
    }).replace(/<script defer src="(?:\.{1,2}\/)+folio\/katex\/katex\.min\.js"><\/script>\n?/g, '')
    if (result !== original) fs.writeFileSync(file, result)
  }
}
visit(root)
console.log('Typeset', count, 'formulas')
