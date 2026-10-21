import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, PointerEvent as ReactPointerEvent } from 'react'
import Button from '@/components/Button/Button'
import { ApiError } from '@/lib/api'
import styles from './PhotoEditorDialog.module.css'

const CROP_MAX_BYTES = 1_800_000
const ZOOM_MIN = 1
const ZOOM_MAX = 3

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality))
}

async function cropBlob(
  img: HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  outWidth: number,
  outHeight: number,
  preserveAlpha: boolean,
  baseName: string,
): Promise<{ blob: Blob; name: string }> {
  const canvas = document.createElement('canvas')
  canvas.width = outWidth
  canvas.height = outHeight
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('No se pudo procesar la imagen.')
  }
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outWidth, outHeight)
  if (preserveAlpha) {
    const png = await canvasToBlob(canvas, 'image/png')
    if (png && png.size <= CROP_MAX_BYTES) {
      return { blob: png, name: `${baseName}.png` }
    }
  }
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, outWidth, outHeight)
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outWidth, outHeight)
  const jpeg = await canvasToBlob(canvas, 'image/jpeg', 0.85)
  if (!jpeg) {
    throw new Error('No se pudo procesar la imagen.')
  }
  return { blob: jpeg, name: `${baseName}.jpg` }
}

function clampOffsetToStage(
  stage: HTMLDivElement | null,
  img: HTMLImageElement | null,
  x: number,
  y: number,
  scale: number,
) {
  if (!stage || !img || !img.naturalWidth) {
    return { x, y }
  }
  const vpW = stage.clientWidth
  const vpH = stage.clientHeight
  const cover = Math.max(vpW / img.naturalWidth, vpH / img.naturalHeight)
  const maxX = Math.max(0, (img.naturalWidth * cover * scale - vpW) / 2)
  const maxY = Math.max(0, (img.naturalHeight * cover * scale - vpH) / 2)
  return {
    x: Math.min(maxX, Math.max(-maxX, x)),
    y: Math.min(maxY, Math.max(-maxY, y)),
  }
}

function clampZoom(value: number) {
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, value))
}

interface PhotoEditorDialogProps {
  open: boolean
  previewUrl: string | null
  mimeType: string | null
  onClose: () => void
  onCropped: (file: File) => Promise<void>
  aspect?: number
  outputWidth?: number
  title?: string
  saveLabel?: string
  fileBaseName?: string
}

export default function PhotoEditorDialog({
  open,
  previewUrl,
  mimeType,
  onClose,
  onCropped,
  aspect = 1,
  outputWidth = 512,
  title = 'Editar foto',
  saveLabel = 'Guardar foto',
  fileBaseName = 'avatar',
}: PhotoEditorDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const imgRef = useRef<HTMLImageElement>(null)
  const dragRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null)
  const pointersRef = useRef(new Map<number, { x: number; y: number }>())
  const pinchRef = useRef<{
    dist: number
    zoom: number
    startMid: { x: number; y: number }
    offset: { x: number; y: number }
  } | null>(null)
  const liveRef = useRef({ zoom: 1, offset: { x: 0, y: 0 } })
  const pendingRef = useRef(false)

  const [zoom, setZoom] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    liveRef.current = { zoom, offset }
  }, [zoom, offset])

  useEffect(() => {
    pendingRef.current = pending
  }, [pending])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    const el: HTMLDialogElement = dialog
    function handleCancel(event: Event) {
      if (pendingRef.current) {
        event.preventDefault()
      }
    }
    function handleClose() {
      setZoom(1)
      setOffset({ x: 0, y: 0 })
      setError(null)
      onClose()
    }
    function handleBackdrop(event: MouseEvent) {
      if (event.target === el && !pendingRef.current) {
        el.close()
      }
    }
    el.addEventListener('cancel', handleCancel)
    el.addEventListener('close', handleClose)
    el.addEventListener('click', handleBackdrop)
    return () => {
      el.removeEventListener('cancel', handleCancel)
      el.removeEventListener('close', handleClose)
      el.removeEventListener('click', handleBackdrop)
    }
  }, [onClose])

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const el: HTMLDivElement = stage
    function handleWheel(event: WheelEvent) {
      event.preventDefault()
      const rect = el.getBoundingClientRect()
      const anchorX = event.clientX - (rect.left + rect.width / 2)
      const anchorY = event.clientY - (rect.top + rect.height / 2)
      const { zoom: z0, offset: o0 } = liveRef.current
      const next = clampZoom(z0 * Math.exp(-event.deltaY * 0.002))
      const ratio = next / z0
      setZoom(next)
      setOffset(
        clampOffsetToStage(
          el,
          imgRef.current,
          anchorX - (anchorX - o0.x) * ratio,
          anchorY - (anchorY - o0.y) * ratio,
          next,
        ),
      )
    }
    el.addEventListener('wheel', handleWheel, { passive: false })
    return () => el.removeEventListener('wheel', handleWheel)
  }, [])

  function zoomBy(delta: number) {
    const next = clampZoom(zoom + delta)
    const ratio = next / zoom
    setZoom(next)
    setOffset(clampOffsetToStage(stageRef.current, imgRef.current, offset.x * ratio, offset.y * ratio, next))
  }

  function handleZoomChange(event: ChangeEvent<HTMLInputElement>) {
    const next = clampZoom(Number(event.target.value))
    const ratio = next / zoom
    setZoom(next)
    setOffset(clampOffsetToStage(stageRef.current, imgRef.current, offset.x * ratio, offset.y * ratio, next))
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (!previewUrl) return
    event.currentTarget.setPointerCapture(event.pointerId)
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (pointersRef.current.size === 1) {
      dragRef.current = { x: event.clientX, y: event.clientY, ox: offset.x, oy: offset.y }
      pinchRef.current = null
    } else if (pointersRef.current.size >= 2) {
      dragRef.current = null
      const [a, b] = [...pointersRef.current.values()]
      pinchRef.current = {
        dist: Math.hypot(a.x - b.x, a.y - b.y) || 1,
        zoom,
        startMid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
        offset: { ...offset },
      }
    }
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!pointersRef.current.has(event.pointerId)) return
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    const pinch = pinchRef.current
    if (pinch && pointersRef.current.size >= 2) {
      const [a, b] = [...pointersRef.current.values()]
      const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1
      const next = clampZoom(pinch.zoom * (dist / pinch.dist))
      const stage = stageRef.current
      if (stage) {
        const rect = stage.getBoundingClientRect()
        const centerX = rect.left + rect.width / 2
        const centerY = rect.top + rect.height / 2
        const ratio = next / pinch.zoom
        setZoom(next)
        setOffset(
          clampOffsetToStage(
            stage,
            imgRef.current,
            (a.x + b.x) / 2 - centerX - (pinch.startMid.x - centerX - pinch.offset.x) * ratio,
            (a.y + b.y) / 2 - centerY - (pinch.startMid.y - centerY - pinch.offset.y) * ratio,
            next,
          ),
        )
      }
      return
    }
    const drag = dragRef.current
    if (!drag) return
    setOffset(
      clampOffsetToStage(
        stageRef.current,
        imgRef.current,
        drag.ox + event.clientX - drag.x,
        drag.oy + event.clientY - drag.y,
        zoom,
      ),
    )
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    pointersRef.current.delete(event.pointerId)
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    if (pointersRef.current.size < 2) {
      pinchRef.current = null
    }
    const [rest] = [...pointersRef.current.values()]
    if (rest) {
      dragRef.current = { x: rest.x, y: rest.y, ox: offset.x, oy: offset.y }
    } else {
      dragRef.current = null
    }
  }

  async function handleSave() {
    if (!previewUrl) return
    setPending(true)
    setError(null)
    try {
      const img = imgRef.current
      const stage = stageRef.current
      if (!img || !stage || !img.naturalWidth) {
        throw new Error('No se pudo procesar la imagen.')
      }
      const vpW = stage.clientWidth
      const vpH = stage.clientHeight
      const cover = Math.max(vpW / img.naturalWidth, vpH / img.naturalHeight) * zoom
      const sw = vpW / cover
      const sh = vpH / cover
      const sx = Math.max(
        0,
        Math.min(img.naturalWidth / 2 - offset.x / cover - sw / 2, img.naturalWidth - sw),
      )
      const sy = Math.max(
        0,
        Math.min(img.naturalHeight / 2 - offset.y / cover - sh / 2, img.naturalHeight - sh),
      )
      const preserveAlpha = mimeType === 'image/png' || mimeType === 'image/webp'
      const outputHeight = Math.round(outputWidth / aspect)
      const { blob, name } = await cropBlob(
        img,
        sx,
        sy,
        sw,
        sh,
        outputWidth,
        outputHeight,
        preserveAlpha,
        fileBaseName,
      )
      await onCropped(new File([blob], name, { type: blob.type }))
      dialogRef.current?.close()
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo procesar o subir la imagen. Inténtalo de nuevo.',
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <dialog ref={dialogRef} className={styles.dialog} aria-labelledby="photo-editor-title">
      <div className={styles.header}>
        <h2 id="photo-editor-title" className={styles.title}>
          {title}
        </h2>
        <button
          className={styles.close}
          type="button"
          aria-label="Cerrar"
          disabled={pending}
          onClick={() => dialogRef.current?.close()}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 14 14"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d="M2 2l10 10M12 2L2 12" />
          </svg>
        </button>
      </div>

      <div className={styles.body}>
        <div
          ref={stageRef}
          className={`${styles.stage} ${aspect === 1 ? '' : styles.stageWide} ${previewUrl ? styles.stageReady : ''}`}
          style={{ aspectRatio: String(aspect) }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          {previewUrl ? (
            <img
              ref={imgRef}
              className={styles.stageImg}
              src={previewUrl}
              alt="Vista previa de la imagen"
              draggable={false}
              style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})` }}
            />
          ) : null}
          <div
            className={`${styles.mask} ${aspect === 1 ? styles.maskCircle : styles.maskRect}`}
            aria-hidden="true"
          />
        </div>

        {error ? (
          <p className={styles.error} role="alert">
            {error}
          </p>
        ) : null}

        <p className={styles.hint}>Arrastra para mover · rueda o pellizco para acercar</p>

        <div className={styles.controls}>
          <button
            className={styles.step}
            type="button"
            aria-label="Alejar"
            disabled={pending}
            onClick={() => zoomBy(-0.25)}
          >
            −
          </button>
          <input
            className={styles.slider}
            type="range"
            min={ZOOM_MIN}
            max={ZOOM_MAX}
            step={0.05}
            value={zoom}
            aria-label="Zoom"
            onChange={handleZoomChange}
          />
          <button
            className={styles.step}
            type="button"
            aria-label="Acercar"
            disabled={pending}
            onClick={() => zoomBy(0.25)}
          >
            +
          </button>
          <button
            className={styles.center}
            type="button"
            disabled={pending}
            onClick={() => setOffset({ x: 0, y: 0 })}
          >
            Centrar
          </button>
        </div>
      </div>

      <div className={styles.footer}>
        <Button variant="secondary" disabled={pending} onClick={() => dialogRef.current?.close()}>
          Cancelar
        </Button>
        <Button disabled={pending || !previewUrl} onClick={() => void handleSave()}>
          {pending ? 'Subiendo…' : saveLabel}
        </Button>
      </div>
    </dialog>
  )
}
