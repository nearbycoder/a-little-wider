// These checks need only Node. Decoding the streams, listening for clicks
// and measuring true peak are separate steps in the release procedure.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { lines } from '../play/lines.js'

const url = file => new URL('../' + file, import.meta.url)
const read = file => readFileSync(url(file))
const json = file => JSON.parse(read(file))
const audio = folder =>
  readdirSync(url(folder))
    .filter(n => n.endsWith('.mp3'))
    .map(n => n.slice(0, -4))
    .sort()

// Walk the small, 32-bit ISO BMFF boxes produced by this project's encoder.
function boxes(data) {
  const items = []
  for (let position = 0; position < data.length;) {
    const length = data.readUInt32BE(position)
    assert(length >= 8 && length <= data.length - position, 'Invalid movie box size')
    const tag = data.toString('ascii', position + 4, position + 8)
    items.push({ tag, body: data.subarray(position + 8, position + length) })
    position += length
  }
  return items
}
function path(data, ...tags) {
  for (const tag of tags) {
    const box = boxes(data).find(item => item.tag === tag)
    assert(box, 'Missing movie box ' + tag)
    data = box.body
  }
  return data
}

for (const [name, width, height] of [
  ['trailer', 1920, 1080],
  ['trailer-720', 1280, 720],
]) {
  test(height + 'p fast-start 46 second trailer has one H.264 picture and one stereo AAC track', () => {
    const video = read('media/' + name + '.mp4')
    if (height === 720) assert(video.length < 12000000)

    const container = boxes(video).map(b => b.tag)
    assert(container.indexOf('moov') < container.indexOf('mdat'))
    assert.equal(container[0], 'ftyp')
    const movie = path(video, 'moov')
    const tracks = boxes(movie).filter(b => b.tag === 'trak')
    assert.equal(tracks.length, 2, 'English captions are supplied as a sidecar')
    const formats = []
    for (const { body: track } of tracks) {
      const mdhd = path(track, 'mdia', 'mdhd')
      assert.equal(mdhd[0], 0)
      const seconds = mdhd.readUInt32BE(16) / mdhd.readUInt32BE(12)
      assert(Math.abs(seconds - 46) < 0.06)
      const stbl = path(track, 'mdia', 'minf', 'stbl')
      const [{ tag, body }] = boxes(path(stbl, 'stsd').subarray(8))
      formats.push(tag)
      if (tag === 'avc1') {
        assert.equal(body.readUInt16BE(24), width)
        assert.equal(body.readUInt16BE(26), height)
        assert.equal(path(stbl, 'stsz').readUInt32BE(8), 46 * 30)
      } else {
        assert.equal(body.readUInt16BE(16), 2)
        assert.equal(body.readUInt16BE(24), 48000)
      }
    }
    assert.deepEqual(formats, ['avc1', 'mp4a'])
  })
}

test('the trailer includes every narrated line in one non-overlapping set of English cues', () => {
  const voice = json('scripts/voice-cuts.json')
  const [magic, ...cues] = read('media/trailer.vtt').toString().trim().split(/\n\n/)
  assert.equal(magic, 'WEBVTT')
  assert.equal(cues.length, 20)
  let end = 0
  const spoken = []
  const seconds = time => time.split(':').reduce((n, v) => n * 60 + Number(v), 0)
  for (const cue of cues) {
    const [time, ...words] = cue.split('\n')
    const [start, stop] = time.split(' --> ').map(seconds)
    assert(start >= end && stop <= 46 && stop > start)
    end = stop
    const text = words.join(' ')
    assert(text.length > 0 && words.every(line => line.length <= 48))
    if (!text.startsWith('[')) spoken.push(text)
  }
  const recorded = new Set(audio('media/voice'))
  const script = Object.entries(voice)
    .filter(([id]) => recorded.has(id))
    .map(([, cut]) => cut[3])
  assert.deepEqual(spoken, script)
  assert.equal(spoken.length, 12)
})

test('recording lists match the game captions, effects, original score and edit lists', () => {
  const score = json('scripts/score-cuts.json')
  const voice = json('scripts/voice-cuts.json')
  assert.equal(Object.keys(lines).length, 39)
  assert.deepEqual(audio('audio/voice'), Object.keys(lines).sort())
  assert.deepEqual([...audio('audio/voice'), ...audio('media/voice')].sort(), Object.keys(voice).sort())
  for (const [id, line] of Object.entries(lines)) {
    assert.equal(line.text, voice[id][3])
    assert(line.seconds > 0 && line.seconds < 9)
  }
  assert.equal(lines.wider.text, 'Easy now. Just a little wider.')
  const tracks = [...audio('audio/music'), ...audio('audio/fx'), 'marquee']
  assert.equal(tracks.length, 20)
  assert.deepEqual(tracks.sort(), Object.keys(score).sort())
  assert(read('media/marquee.mp3').length > 200000)
})
