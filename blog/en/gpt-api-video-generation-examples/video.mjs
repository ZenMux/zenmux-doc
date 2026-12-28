#!/usr/bin/env node
// ZenMux video client. Node.js >=22. Run in a private directory.
import fs from 'node:fs'
import https from 'node:https'
import { randomUUID } from 'node:crypto'
import { setTimeout as sleep } from 'node:timers/promises'

const MODEL = 'bytedance/doubao-seedance-2.0'
const NATIVE = 'https://zenmux.ai/api/v1/videos'
const VERTEX = 'https://zenmux.ai/api/vertex-ai/v1/publishers/bytedance/models/doubao-seedance-2.0:'
const JOB = 'job.json', CLIP = 'clip.mp4'
const POLL = 15, RUN = 900, TIMEOUT = 60
const DELAYS = [15, 30, 60]
const RETRY = new Set([429, 500, 502, 503, 504])
const CHECK = 'Check submission before starting again'
const LIMIT = 256 * 1024 * 1024
const transient = new Set(['ABORT_ERR', 'EAI_AGAIN', 'ENOTFOUND', 'ETIMEDOUT',
  'ECONNRESET', 'ECONNREFUSED', 'EPIPE', 'ERR_STREAM_PREMATURE_CLOSE'])

class Stop extends Error {}

function valid(mode, ref) {
  if (typeof ref !== 'string' || !ref || /[\s<>]/.test(ref)) return false
  if (mode === 'native') return /^[A-Za-z0-9_-][A-Za-z0-9._~-]*$/.test(ref)
  return mode === 'vertex' && ref.includes('/operations/') && !ref.endsWith('/')
}

function exists(file) {
  return fs.lstatSync(file, { throwIfNoEntry: false }) !== undefined
}

function save(file, data) {
  const tmp = '.' + randomUUID()
  fs.writeFileSync(tmp, data, { flag: 'wx', mode: 0o600, flush: true })
  try {
    if (file === JOB) fs.renameSync(tmp, file)
    else fs.linkSync(tmp, file) // Never replace an existing video.
  } finally {
    fs.rmSync(tmp, { force: true })
  }
}

function request(url, payload, key, timeout) {
  const target = new URL(url)
  if (target.protocol !== 'https:' || target.username || target.password)
    throw new Stop('Expected an HTTPS video URL')
  if (key && target.host !== 'zenmux.ai') throw new Stop('Unexpected API host')
  const headers = { 'Accept-Encoding': 'identity' }
  if (key) headers.Authorization = 'Bearer ' + key
  const body = payload ? JSON.stringify(payload) : undefined
  if (body) {
    headers['Content-Type'] = 'application/json'
    headers['Content-Length'] = Buffer.byteLength(body)
  }
  const signal = AbortSignal.timeout(Math.max(1, Math.floor(timeout)))
  return new Promise((resolve, reject) => {
    const req = https.request(target, {
      method: body ? 'POST' : 'GET', headers, signal, agent: false
    }, res => {
      const status = res.statusCode
      res.on('error', reject)
      if (status !== 200 && !(key && status >= 200 && status < 300)) {
        resolve({ status })
        res.destroy()
        return
      }
      let size = 0
      const chunks = []
      res.on('data', chunk => {
        size += chunk.length
        if (size > LIMIT) {
          reject(new Stop('HTTP response exceeds 256 MiB'))
          res.destroy()
        } else chunks.push(chunk)
      })
      res.on('end', () => resolve({ status, raw: Buffer.concat(chunks) }))
    })
    req.on('error', reject)
    req.end(body)
  })
}

async function run(args) {
  const deadline = performance.now() + RUN * 1000
  async function pause(seconds) {
    if (performance.now() + seconds * 1000 >= deadline)
      throw new Stop('Local time limit reached')
    await sleep(seconds * 1000)
  }

  async function call(url, payload, { create = false, media = false } = {}) {
    for (let i = 0; i < 4; i++) {
      const left = deadline - performance.now()
      if (left <= 0) throw new Stop('Local time limit reached')
      let reason
      try {
        const { status, raw } = await request(url, payload, media ? null : key,
          Math.min(TIMEOUT * 1000, left))
        if (raw) {
          if (media) return raw
          const result = JSON.parse(raw.toString('utf8'))
          if (!result || typeof result !== 'object' || Array.isArray(result))
            throw new Stop('Invalid JSON response')
          return result
        }
        reason = 'HTTP ' + status
        if (!RETRY.has(status)) throw new Stop(reason)
      } catch (err) {
        if (!transient.has(err.code)) throw err
        reason = 'Connection interrupted or timed out'
      }
      if (create || i === DELAYS.length) throw new Stop(reason)
      console.error(reason + '. Retry in ' + DELAYS[i] + 's')
      await pause(DELAYS[i])
    }
  }

  if (exists(CLIP)) throw new Stop('clip.mp4 exists')
  const saved = exists(JOB)
  let mode, ref, prompt
  if (saved) {
    let state
    try { state = JSON.parse(fs.readFileSync(JOB, 'utf8')) }
    catch { throw new Stop(CHECK) }
    if (!valid(state?.mode, state?.ref)) throw new Stop(CHECK)
    if (args.length) throw new Stop('Saved job found. Resume without arguments')
    mode = state.mode
    ref = state.ref
  } else if (args.length === 2 && ['native', 'vertex'].includes(args[0]) && args[1].trim()) {
    mode = args[0]
    prompt = args[1]
  } else throw new Stop('New job: video.mjs native|vertex "prompt". Resume: video.mjs')

  const key = process.env.ZENMUX_API_KEY
  if (!key || /[^\x21-\x7e]/.test(key)) throw new Stop('Set ZENMUX_API_KEY to a valid key')
  if (!saved) {
    fs.writeFileSync(JOB, '{}\n', { flag: 'wx', mode: 0o600, flush: true })
    if (mode === 'native') {
      const payload = { model: MODEL, duration: 5, content: [{ type: 'text', text: prompt }] }
      ref = (await call(NATIVE, payload, { create: true })).id
    } else {
      const payload = { instances: [{ prompt }], parameters: { durationSeconds: 5 } }
      ref = (await call(VERTEX + 'predictLongRunning', payload, { create: true })).name
    }
    if (!valid(mode, ref)) throw new Stop(CHECK)
    save(JOB, JSON.stringify({ mode, ref }))
  }

  let data
  while (true) {
    if (mode === 'native') {
      const res = await call(NATIVE + '/' + ref)
      if (res.status === 'failed') throw new Stop('Generation failed: ' + (res.error?.code ?? 'unknown'))
      if (!['queued', 'running', 'succeeded'].includes(res.status))
        throw new Stop('Unexpected native status')
      console.log(res.status)
      if (res.status === 'succeeded') {
        if (!res.content?.video_url) throw new Stop('No video')
        data = await call(res.content.video_url, undefined, { media: true })
        break
      }
    } else {
      const res = await call(VERTEX + 'fetchPredictOperation', { operationName: ref })
      if ('error' in res) throw new Stop('Vertex error: ' + (res.error?.code ?? 'unknown'))
      if (res.done === true) {
        const videos = res.response?.videos
        if (!Array.isArray(videos) || !videos.length) {
          const reasons = res.response?.raiMediaFilteredReasons
          throw new Stop('No video' + (reasons?.length ? ': ' + JSON.stringify(reasons) : ''))
        }
        const video = videos[0]
        if (video.bytesBase64Encoded) {
          const b64 = video.bytesBase64Encoded
          if (typeof b64 !== 'string' || b64.length % 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(b64))
            throw new Stop('Invalid Base64')
          data = Buffer.from(b64, 'base64')
        } else if (video.gcsUri) data = await call(video.gcsUri, undefined, { media: true })
        else throw new Stop('No video')
        break
      }
      if ('done' in res && res.done !== false) throw new Stop('Unexpected Vertex status')
      console.log('pending')
    }
    await pause(POLL)
  }
  if (data.length < 12 || !data.subarray(4, 8).equals(Buffer.from('ftyp')))
    throw new Stop('Missing MP4 header')
  save(CLIP, data)
  console.log(CLIP)
}

run(process.argv.slice(2)).catch(err => {
  console.error(err instanceof Stop ? err.message : err.name + ': check the response and local files')
  process.exitCode = 1
})
