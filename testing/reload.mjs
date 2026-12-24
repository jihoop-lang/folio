// Exercise the real development server, including an unsuccessful rebuild.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {readFileSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {setTimeout as sleep} from 'node:timers/promises'

const [project, program, ...prefix] = process.argv.slice(2)
const server = spawn(program, [...prefix, 'dev', join(project, 'folio.toml')], {
  env: {...process.env, FOLIO_PORT: '0'},
  stdio: ['ignore', 'pipe', 'pipe']
})
const finished = once(server, 'exit')
let log = ''
let errors = ''
server.stdout.on('data', bytes => { log += bytes })
server.stderr.on('data', bytes => { errors += bytes })

async function until(check) {
  for (let attempt = 0; attempt < 100 && server.exitCode === null; attempt++) {
    if (await check()) return
    await sleep(50)
  }
  assert.fail('Preview did not update\n' + log + errors)
}

try {
  const address = /Preview at (http:\/\/127\.0\.0\.1:\d+\/)/
  await until(() => address.test(log))
  const url = log.match(address)[1]
  async function get(path) {
    const response = await fetch(url + path, {signal: AbortSignal.timeout(3000)})
    assert.equal(response.status, 200)
    return response.text()
  }

  assert.match(await get(''), /__folio_revision/)
  assert.doesNotMatch(readFileSync(join(project, 'dist/index.html'), 'utf8'), /__folio_revision/)
  const revision = () => get('__folio_revision')
  const before = await revision()
  const lesson = join(project, 'docs/boolean.md')
  writeFileSync(lesson, 'No heading\n')
  await until(() => errors.includes('start a page'))
  assert.equal(await revision(), before)
  writeFileSync(lesson, '# New lesson\n')
  await until(async () => await revision() !== before)
  assert.match(await get('boolean/'), /New lesson/)
  assert.match(await get('search.json'), /New lesson/)

  // A same-length edit must also invalidate the snapshot.
  const next = await revision()
  writeFileSync(lesson, '# Old lesson\n')
  await until(async () => await revision() !== next)
  assert.match(await get('boolean/'), /Old lesson/)
} finally {
  server.kill()
  await finished
}
