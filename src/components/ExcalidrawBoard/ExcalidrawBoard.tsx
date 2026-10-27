import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { mergeScene } from '@/lib/notebooks'
import type { ExcalidrawElement, SceneFiles } from '@/lib/notebooks'
import type { ExcalidrawImperativeAPI } from './ExcalidrawLazy'
import styles from './ExcalidrawBoard.module.css'

const LazyExcalidraw = lazy(() =>
  import('./ExcalidrawLazy').then((module) => ({ default: module.Excalidraw })),
)

interface ExcalidrawBoardProps {
  elements: ExcalidrawElement[]
  files: SceneFiles
  deletedInkIds: string[]
  onSceneChange: (elements: ExcalidrawElement[], files: SceneFiles) => void
  onApi?: (api: ExcalidrawImperativeAPI | null) => void
}

function currentTheme(): 'dark' | 'light' {
  try {
    return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

export default function ExcalidrawBoard({
  elements,
  files,
  deletedInkIds,
  onSceneChange,
  onApi,
}: ExcalidrawBoardProps) {
  const timerRef = useRef<number | null>(null)
  const onApiRef = useRef(onApi)
  const apiRef = useRef<ExcalidrawImperativeAPI | null>(null)
  const filesRef = useRef<SceneFiles>(files)
  const [apiReady, setApiReady] = useState(false)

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

  useEffect(() => {
    if (!apiReady) return
    const api = apiRef.current
    if (!api) return
    const live = api.getSceneElements() as unknown as ExcalidrawElement[]
    const merged = mergeScene(
      { elements: live, files: filesRef.current as Record<string, unknown>, deletedInkIds: [] },
      { elements, files: files as Record<string, unknown>, deletedInkIds },
    )
    const same =
      merged.elements.length === live.length &&
      merged.elements.every((element, index) => element === live[index])
    if (same) return
    void import('@excalidraw/excalidraw').then(({ CaptureUpdateAction }) => {
      api.updateScene({ elements: merged.elements, captureUpdate: CaptureUpdateAction.NEVER })
    })
    filesRef.current = merged.files as SceneFiles
  }, [apiReady, elements, files, deletedInkIds])

  return (
    <div className={styles.board}>
      <Suspense fallback={<p className={styles.loading}>Cargando pizarra…</p>}>
        <LazyExcalidraw
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          initialData={{ elements: elements as any, files }}
          onChange={(next, _appState, changedFiles) => {
            if (changedFiles) {
              filesRef.current = changedFiles
            }
            if (timerRef.current !== null) {
              window.clearTimeout(timerRef.current)
            }
            const snapshot = [...next] as ExcalidrawElement[]
            const filesSnapshot = filesRef.current
            timerRef.current = window.setTimeout(() => {
              onSceneChange(snapshot, filesSnapshot)
            }, 1000)
          }}
          excalidrawAPI={(api) => {
            apiRef.current = api
            setApiReady(api !== null)
            onApiRef.current?.(api)
          }}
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
            tools: { image: true },
          }}
        />
      </Suspense>
    </div>
  )
}
