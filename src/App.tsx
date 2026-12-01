import { Component, lazy, Suspense, useEffect } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { Minus, Pause, Plus, RotateCcw, RotateCw } from 'lucide-react'
import { useStudio } from './store'
import { useCabinetAudio } from './useCabinetAudio'

const Scene = lazy(() => import('./Scene'))

class SceneBoundary extends Component<{ children: ReactNode }, { error: string | null }> {
  state = { error: null as string | null }
  static getDerivedStateFromError(error: Error) { return { error: error.message } }
  componentDidCatch(error: Error, info: ErrorInfo) {
    useStudio.setState({ error: error.message, loaded: false })
    console.error('3D viewer:', error, info)
  }
  render() {
    if (!this.state.error) return this.props.children
    return <div className="canvas-message" role="alert">
      <h1>Model sa nepodarilo načítať.</h1>
      <p>Skontrolujte pripojenie a skúste stránku obnoviť.</p>
      <button onClick={() => location.reload()}>Obnoviť</button>
    </div>
  }
}

export default function App() {
  useCabinetAudio()
  const loaded = useStudio(s => s.loaded)
  const error = useStudio(s => s.error)
  const hovered = useStudio(s => s.hovered)
  const autoRotate = useStudio(s => s.autoRotate)
  const doors = useStudio(s => s.doors)
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW()

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : ''
    return () => { document.body.style.cursor = '' }
  }, [hovered])

  return <main className="viewer" aria-label="Interaktívna skrinka" aria-describedby="viewer-instructions">
    <div className="canvas-wrap"><SceneBoundary><Suspense fallback={null}><Scene /></Suspense></SceneBoundary></div>
    {!loaded && !error && <div className="loading-scene" role="status" aria-label="Načítava sa model"><span className="loading-ring" aria-hidden="true" /></div>}
    <div className="camera-tools" role="group" aria-label="Ovládanie pohľadu">
      <button disabled={!loaded} aria-label="Oddialiť" title="Oddialiť" onClick={() => useStudio.setState(s => ({ zoomRequest: s.zoomRequest - 1 }))}><Minus size={18} /></button>
      <button disabled={!loaded} aria-label="Priblížiť" title="Priblížiť" onClick={() => useStudio.setState(s => ({ zoomRequest: s.zoomRequest + 1 }))}><Plus size={18} /></button>
      <span className="tool-divider" aria-hidden="true" />
      <button disabled={!loaded} aria-label={autoRotate ? 'Zastaviť otáčanie' : 'Automatické otáčanie'} aria-pressed={autoRotate} title={autoRotate ? 'Zastaviť otáčanie' : 'Automatické otáčanie'} onClick={() => useStudio.setState({ autoRotate: !autoRotate })}>{autoRotate ? <Pause size={17} /> : <RotateCw size={18} />}</button>
      <button disabled={!loaded} aria-label="Obnoviť pohľad a zavrieť dvierka" title="Obnoviť pohľad" onClick={() => useStudio.getState().reset()}><RotateCcw size={17} /></button>
    </div>
    <p id="viewer-instructions" className="sr-only">Potiahnutím otočíte model. Kolieskom alebo dvoma prstami zmeníte priblíženie. Kliknutím otvoríte dvierka. Klávesnicou sú dvierka dostupné cez Tab.</p>
    <span className="sr-only" role="status" aria-live="polite">Ľavé dvierka {doors.left ? 'otvorené' : 'zatvorené'}, pravé dvierka {doors.right ? 'otvorené' : 'zatvorené'}.</span>
    {needRefresh && <div className="update-notice" role="status">Nová verzia je pripravená.<button onClick={() => void updateServiceWorker(true)}>Aktualizovať</button></div>}
  </main>
}
