import assert from 'node:assert/strict'
import {loadWorker} from '../testing/worker.mjs'

const {request} = await loadWorker(process.argv[2])
const source = 'print("partial")\nlet n = 0\nprintln(1 / n)'
for (const mode of ['run', 'check']) {
  for (const runtimeErrors of [false, true]) {
    const result = await request({mode, source, runtimeErrors})
    assert.equal(result.error, 1, result.output)
    assert.equal(result.status, null)
    assert.match(result.output, /^demo\.jhp:3:11: error: .*\n.*\n.*\[JH1037\]/)
    assert.doesNotMatch(result.output, /partial/)
    assert.equal(result.stderr, undefined)
  }
}
const program = 'import std.io\nfn main() -> i64 { io.print("hello"); io.put(2, "failed"); 1 }'
assert.deepEqual(await request({source: program, runtimeErrors: true}),
  {status: 1, error: 0, output: 'hellofailed', stderr: 'failed'})
assert.deepEqual(await request({source: program}), {status: 1, error: 0, output: 'hellofailed'})
assert.deepEqual(await request({source: 'println(42)', runtimeErrors: true}), {status: 0, error: 0, output: '42\n'})
assert.deepEqual(await request({source: 'fn main() -> i64 { 1 }', runtimeErrors: true}), {status: 1, error: 0, output: ''})
assert.deepEqual(await request({source: 'println(7)'}), {status: 0, error: 0, output: '7\n'})
