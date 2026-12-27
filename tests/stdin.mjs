import assert from 'node:assert/strict'
import {loadWorker} from '../testing/worker.mjs'

const {request, fetches} = await loadWorker(process.argv[2])
const limit = 65536
const lamp = '💡'
const exact = 'x'.repeat(limit - 4) + lamp

if (process.argv[3] === 'limits') {
  const source = 'fn main() -> i64 { return 42 }'
  for (const stdin of ['x'.repeat(limit + 1), exact + 'x', 'x'.repeat(limit - 3) + lamp]) {
    assert.deepEqual(await request({source, stdin}), {
      error: true, output: 'Standard input exceeded 64 KiB (65536 UTF-8 bytes).'
    })
  }
  for (const stdin of [null, 42, new Uint8Array(1)]) {
    assert.deepEqual(await request({source, stdin}), {
      error: true, output: 'Expected standard input to be a string.'
    })
  }
  assert.deepEqual(fetches, [])
} else {
  // Split a multibyte character across two reads and read again after EOF.
  const source = `import "@libjihoop/platform.jhp" { os_read, os_write }
fn main() -> i64 {
    var buf = zeroed([127]u8)
    if os_write(0, &buf[0], 1) >= 0 { return 1 }
    while true {
        let n = os_read(0, &buf[0], 127)
        if n < 0 { return 2 }
        if n == 0 { break }
        if os_write(1, &buf[0], n) != n { return 3 }
    }
    return os_read(0, &buf[0], 1)
}`
  for (const stdin of ['a'.repeat(126) + lamp + '\r\nb\0c', '', exact]) {
    assert.deepEqual(await request({mode: 'run', source, stdin}), {status: 0, error: 0, output: stdin})
  }
  // Leave unread bytes behind. The next request must start with a fresh stream.
  const first = `import "@libjihoop/platform.jhp" { os_read, os_write }
fn main() -> i64 {
    var ch = zeroed(u8)
    if os_read(0, &ch, 1) != 1 { return 1 }
    if os_write(1, &ch, 1) != 1 { return 2 }
    return 0
}`
  assert.deepEqual(await request({source: first, stdin: 'abc'}), {status: 0, error: 0, output: 'a'})
  assert.deepEqual(await request({source}), {status: 0, error: 0, output: ''})
  assert.deepEqual(await request({source, stdin: 'new'}), {status: 0, error: 0, output: 'new'})
  assert.deepEqual(await request({mode: 'check', source, stdin: exact + 'x'}), {status: null, error: 0, output: ''})

  // Jihoop accepts '-' as its source filename to read a program from fd 0.
  const compiler = await request({name: '-', source: '', stdin: 'fn main() -> i64 { return 42 }'})
  assert.ok(compiler.error)
  assert.equal(compiler.status, null)
}
