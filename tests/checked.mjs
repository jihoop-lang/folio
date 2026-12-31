import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {loadWorker} from '../testing/worker.mjs'

const root = process.argv[2]
const {request} = await loadWorker(root)
const page = readFileSync(join(root, 'index.html'), 'utf8')
const entries = Array.from(page.matchAll(/<div class="folio-block" ([^>]*)><pre><code class="language-jihoop">([^<]*)<\/code>/g),
  ([, attributes, code]) => ({
    name: attributes.includes('data-checked') ? 'demo.jihoop' : 'demo.jhp',
    mode: attributes.match(/data-mode="(\w+)"/)[1],
    source: code.replaceAll('&quot;', '"')
  }))
assert.equal(entries.length, 3)
const [program, proof, systems] = entries
assert.deepEqual(await request({...program, stdin: 'Jihoop\n'}), {error: 0, status: 0, output: '안녕, Jihoop\n'})
assert.deepEqual(await request(proof), {error: 0, status: null, output: ''})
const goals = await request({...proof, goals: true})
assert.equal(goals.error, 0, goals.output)
assert.match(goals.output, /demo\.jihoop:1:\d+ goal in twice before decide/)
assert.deepEqual(await request(systems), {error: 0, status: 0, output: '42\n'})
const rejected = await request({...program, source: systems.source})
assert.equal(rejected.error, 1)
assert.equal(rejected.status, null)
assert.match(rejected.output, /^demo\.jihoop:1:1: error: /)
