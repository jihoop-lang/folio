// Keep the request path as written, without URL dot-segment normalization.
import assert from 'node:assert/strict'
import {symlinkSync, writeFileSync} from 'node:fs'
import {get} from 'node:http'
import {resolve} from 'node:path'

const root = resolve(process.argv[2])
const dist = resolve(root, 'dist')
const url = process.env.FOLIO_URL

function request(path) {
  return new Promise((done, reject) => {
    const client = get(url, {path, agent: false}, response => {
      let body = ''
      response.setEncoding('utf8')
      response.on('data', chunk => { body += chunk })
      response.on('end', () => done([response.statusCode, body]))
      response.on('error', reject)
    })
    client.setTimeout(3000, () => client.destroy(new Error(path)))
    client.on('error', reject)
  })
}

writeFileSync(resolve(dist, '한 글.txt'), '한 글')
assert.deepEqual(await request('/' + encodeURIComponent('한 글.txt')), [200, '한 글'])
const blocked = [
  '/%2e%2e/folio.toml', '/..%5cfolio.toml', '/boolean/../index.html', '//index.html',
  '/index.html%00.txt', '/index.html%3A%3A$DATA', '/%zz', '/outside/README.md'
]
symlinkSync(resolve(root, 'docs'), resolve(dist, 'outside'), 'junction')
if (process.platform !== 'win32') {
  symlinkSync(resolve(root, 'folio.toml'), resolve(dist, 'alias'))
  blocked.push('/alias')
}
for (const path of blocked) assert.deepEqual(await request(path), [404, 'Not found'], path)
