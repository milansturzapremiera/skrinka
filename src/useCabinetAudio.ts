import { useEffect } from 'react'
import { connectDoorAudio } from './audio'

export function useCabinetAudio() {
  useEffect(() => {
    const audio = new Audio('/Erika.mp3')
    audio.loop = true
    audio.preload = 'auto'
    const disconnect = connectDoorAudio(audio)
    return () => {
      disconnect()
      audio.removeAttribute('src')
      audio.load()
    }
  }, [])
}
