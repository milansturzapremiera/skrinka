import assert from 'node:assert/strict'
import { connectDoorAudio } from '../src/audio.ts'
import { useStudio } from '../src/store.ts'

const calls = []
const audio = {
  currentTime: 0,
  play() { calls.push('play'); return Promise.resolve() },
  pause() { calls.push('pause') },
}
const disconnect = connectDoorAudio(audio)
assert.deepEqual(calls, [], 'Closed cabinet starts silent')
useStudio.getState().toggleDoor('left')
assert.deepEqual(calls, ['play'], 'Playback starts synchronously in the door action')
audio.currentTime = 12
useStudio.getState().toggleDoor('right')
useStudio.getState().toggleDoor('left')
assert.deepEqual(calls, ['play'], 'Second door and closing only one door do not interrupt music')
assert.equal(audio.currentTime, 12, 'Track position is preserved')
useStudio.getState().toggleDoor('right')
assert.deepEqual(calls, ['play'], 'Music continues during the final closing animation')
useStudio.setState({ doorsClosed: true })
assert.deepEqual(calls, ['play', 'pause'], 'Music stops when both doors finish closing')
assert.equal(audio.currentTime, 0, 'Next opening starts from the beginning')
useStudio.getState().toggleDoor('right')
useStudio.getState().reset()
assert.deepEqual(calls, ['play', 'pause', 'play'], 'Reset preserves sound during closing')
useStudio.setState({ doorsClosed: true })
assert.deepEqual(calls, ['play', 'pause', 'play', 'pause'])
disconnect()
const count = calls.length
useStudio.getState().toggleDoor('left')
assert.equal(calls.length, count, 'Unmount removes the subscription')

// Old play() rejection must not change a newer playback request after rapid reopen.
useStudio.setState({ doors: { left: false, right: false }, doorsClosed: true })
const requests = []
const racingAudio = {
  currentTime: 0,
  play() { return new Promise((resolve, reject) => requests.push({ resolve, reject })) },
  pause() {},
}
const stopRacingAudio = connectDoorAudio(racingAudio)
useStudio.getState().toggleDoor('left')
useStudio.getState().toggleDoor('left')
useStudio.setState({ doorsClosed: true })
useStudio.getState().toggleDoor('left')
requests[0].reject(new DOMException('Interrupted', 'AbortError'))
requests[1].resolve()
await Promise.resolve()
useStudio.getState().toggleDoor('right')
assert.equal(requests.length, 2, 'A stale rejection must not restart newer playback')
stopRacingAudio()
console.log('PASS: silent initial state; synchronous gesture playback; both-door sequence; closing animation; reset; cleanup; rapid reopen race.')
