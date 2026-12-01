import { useStudio } from './store.ts'

/** Subscribe synchronously so play() runs inside the door's click/tap gesture. */
export function connectDoorAudio(audio: HTMLAudioElement) {
  let playing = false
  let request = 0

  const sync = () => {
    const state = useStudio.getState()
    const active = !state.doorsClosed && !state.error
    if (active === playing) return
    playing = active
    const currentRequest = ++request

    if (active) {
      void audio.play().catch((error: unknown) => {
        if (currentRequest !== request) return
        playing = false
        if (!(error instanceof DOMException && error.name === 'AbortError')) {
          console.warn('Hudbu sa nepodarilo spustiť:', error)
        }
      })
    } else {
      audio.pause()
      audio.currentTime = 0
    }
  }

  const unsubscribe = useStudio.subscribe(sync)
  sync()
  return () => {
    unsubscribe()
    ++request
    audio.pause()
    audio.currentTime = 0
  }
}
