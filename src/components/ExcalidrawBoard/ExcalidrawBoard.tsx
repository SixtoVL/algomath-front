import { Suspense, lazy, useEffect, useRef } from 'react'
import type { ExcalidrawElement } from '@/lib/notebooks'
import type { ExcalidrawImperativeAPI } from './ExcalidrawLazy'
import styles from './ExcalidrawBoard.module.css'

const LazyExcalidraw = lazy(() =>
  import('./ExcalidrawLazy').then((module) => ({ default: module.Excalidraw })),
)

interface ExcalidrawBoardProps {
  elements: ExcalidrawElement[]
  onSceneChange: (elements: ExcalidrawElement[]) => void
  onApi?: (api: ExcalidrawImperativeAPI | null) => void
}

function currentTheme(): 'dark' | 'light' {
  try {
    return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

export default function ExcalidrawBoard({ elements, onSceneChange, onApi }: ExcalidrawBoardProps) {
  const timerRef = useRef<number | null>(null)
  const onApiRef = useRef(onApi)

  useEffect(() => {
    onApiRef.current = onApi
  }, [onApi])

  useEffect(
    () => () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current)
      }
      onApiRef.current?.(null)
    },
    [],
  )

  return (
    <div className={styles.board}>
      <Suspense fallback={<p className={styles.loading}>Cargando pizarra…</p>}>
        <LazyExcalidraw
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          initialData={{ elements: elements as any }}
          onChange={(next) => {
            if (timerRef.current !== null) {
              window.clearTimeout(timerRef.current)
            }
            const snapshot = [...next] as ExcalidrawElement[]
            timerRef.current = window.setTimeout(() => {
              onSceneChange(snapshot)
            }, 1000)
          }}
          excalidrawAPI={(api) => onApiRef.current?.(api)}
          theme={currentTheme()}
          langCode="es-ES"
          validateEmbeddable={[
            /youtube\.com$/,
            /youtu\.be$/,
            /figma\.com$/,
            /github\.com$/,
            /twitter\.com$/,
            /x\.com$/,
            /codesandbox\.io$/,
            /codepen\.io$/,
            /excalidraw\.com$/,
          ]}
          UIOptions={{
            canvasActions: {
              loadScene: false,
              export: false,
              saveToActiveFile: false,
              toggleTheme: false,
              saveAsImage: true,
              clearCanvas: true,
              changeViewBackgroundColor: true,
            },
            tools: { image: false },
          }}
        />
      </Suspense>
    </div>
  )
}
