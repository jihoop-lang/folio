// Exercise the published worker in Node with files from a local site.
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'

export async function loadWorker(root) {
  const fetches = []
  globalThis.self = globalThis
  globalThis.fetch = async path => {
    fetches.push(path)
    return new Response(readFileSync(join(root, path)))
  }
  await import(pathToFileURL(join(root, 'worker.js')))
  async function request(data) {
    let result
    globalThis.postMessage = value => { result = value }
    await self.onmessage({data})
    return result
  }
  return {request, fetches}
}
