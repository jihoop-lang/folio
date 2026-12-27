import assert from 'node:assert/strict'
import {loadWorker} from '../testing/worker.mjs'

const {request} = await loadWorker(process.argv[2])
const source = 'print("partial")\nlet n = 0\nprintln(1 / n)'
const result = await request({source, runtimeErrors: true})
assert.equal(result.error, 0, result.output)
assert.equal(result.status, 1)
assert.match(result.stderr, /^demo\.jhp:3:11: runtime error: .*by zero\n/m)
assert.equal(result.output, 'partial' + result.stderr)
assert.deepEqual(await request({mode: 'check', source, runtimeErrors: true}), {status: null, error: 0, output: ''})
assert.deepEqual(await request({source: 'println(42)', runtimeErrors: true}), {status: 0, error: 0, output: '42\n'})
assert.deepEqual(await request({source: 'fn main() -> i64 { 1 }', runtimeErrors: true}), {status: 1, error: 0, output: ''})
assert.deepEqual(await request({source: 'println(7)'}), {status: 0, error: 0, output: '7\n'})
