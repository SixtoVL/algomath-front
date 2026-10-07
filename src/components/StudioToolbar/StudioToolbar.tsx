import { FLAT_COLORS, MAX_SIZE, MIN_SIZE, PEN_TYPES } from '@/lib/inkTools'
import type { StudioState, StudioTool } from '@/lib/inkTools'
import styles from './StudioToolbar.module.css'

interface StudioToolbarProps {
  value: StudioState
  onChange: (next: StudioState) => void
  onUndo: () => void
  onClear: () => void
  canUndo: boolean
  layout?: 'rail' | 'compact'
}

export default function StudioToolbar({ value, onChange, onUndo, onClear, canUndo, layout = 'rail' }: StudioToolbarProps) {
  function setTool(id: string) {
    if (id === 'pan') {
      onChange({ ...value, tool: 'pan' })
      return
    }
    if (id === 'text') {
      onChange({ ...value, tool: 'text' })
      return
    }
    const pen = PEN_TYPES.find((p) => p.id === id)
    if (!pen) return
    const tool: StudioTool = pen.tool
    onChange({ ...value, tool, size: pen.baseSize })
  }

  return (
    <div className={`${styles.rail} ${layout === 'compact' ? styles.compact : ''}`} role="toolbar" aria-label="Herramientas del cuaderno">
      <div className={styles.group}>
        <p className={styles.groupTitle}>Herramientas</p>
        <div className={styles.pens}>
          {PEN_TYPES.map((pen) => {
            const isOn =
              pen.id === 'pan' || pen.id === 'text' ? value.tool === pen.id : value.tool === pen.tool
            return (
              <button
                key={pen.id}
                type="button"
                className={`${styles.pen} ${isOn ? styles.penOn : ''}`}
                onClick={() => setTool(pen.id)}
                title={pen.id === 'text' ? 'Insertar cuadro de texto: toca la pizarra' : pen.label}
              >
                {pen.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className={styles.group}>
        <p className={styles.groupTitle}>Grosor · {value.size}</p>
        <div className={styles.sliderRow}>
          <input
            className={styles.slider}
            type="range"
            min={MIN_SIZE}
            max={MAX_SIZE}
            value={value.size}
            onChange={(e) => onChange({ ...value, size: Number(e.target.value) })}
            aria-label="Grosor del trazo"
          />
          <div className={styles.preview} aria-hidden="true">
            <span
              className={styles.previewLine}
              style={{
                display: 'block',
                width: '70%',
                height: `${Math.max(1, Math.min(12, value.size / 2))}px`,
                backgroundColor: value.tool === 'eraser' ? '#94a3b8' : value.color,
                opacity: value.tool === 'highlight' ? 0.45 : 1,
              }}
            />
          </div>
        </div>
      </div>

      <div className={styles.group}>
        <p className={styles.groupTitle}>Color</p>
        <div className={styles.swatches}>
          {FLAT_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              className={`${styles.swatch} ${value.color === c ? styles.swatchOn : ''}`}
              style={{ backgroundColor: c }}
              onClick={() => onChange({ ...value, color: c })}
              aria-label={`Color ${c}`}
              title={c}
            />
          ))}
        </div>
      </div>

      <div className={styles.actions}>
        <button type="button" className={styles.action} onClick={onUndo} disabled={!canUndo}>
          Deshacer
        </button>
        <button type="button" className={styles.action} onClick={onClear} disabled={!canUndo}>
          Limpiar
        </button>
      </div>
    </div>
  )
}
