import { useEffect, useRef } from 'react'
import type { ExcalidrawElement } from '@/lib/notebooks'
import styles from './SceneThumb.module.css'

interface SceneThumbProps {
  elements: ExcalidrawElement[]
  width?: number
  height?: number
  label: string
}

export default function SceneThumb({ elements, width = 160, height = 110, label }: SceneThumbProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    let cancelled = false
    const canvas = canvasRef.current
    if (!canvas || elements.length === 0) return
    canvas.width = width
    canvas.height = height
    void import('@/components/ExcalidrawBoard/ExcalidrawLazy').then((module) => {
      if (cancelled) return
      const target = canvasRef.current
      if (!target) return
      void module
        .exportToCanvas(
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          elements as any,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          { exportBackground: true, viewBackgroundColor: '#ffffff' } as any,
          {},
          { exportBackground: true, viewBackgroundColor: '#ffffff' },
        )
        .then((exported: HTMLCanvasElement) => {
          if (cancelled) return
          const ctx = target.getContext('2d')
          if (!ctx) return
          ctx.fillStyle = '#ffffff'
          ctx.fillRect(0, 0, target.width, target.height)
          ctx.drawImage(exported, 0, 0, target.width, target.height)
        })
        .catch(() => undefined)
    })
    return () => {
      cancelled = true
    }
  }, [elements, width, height])

  if (elements.length === 0) {
    return <span className={styles.blank}>Hoja en blanco</span>
  }
  return <canvas ref={canvasRef} className={styles.thumb} aria-label={label} />
}
