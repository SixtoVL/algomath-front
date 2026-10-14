import type { AppState, BinaryFiles } from '@/components/ExcalidrawBoard/ExcalidrawLazy'
import type { ExcalidrawElement } from './notebooks'

const A4_PT: [number, number] = [595.28, 841.89]

export interface LiveScene {
  elements: ExcalidrawElement[]
  appState: AppState
  files: BinaryFiles
}

function sanitizeFilename(name: string): string {
  return name.replace(/[\\/:"*?<>|]+/g, '-').trim().slice(0, 80) || 'cuaderno'
}

async function renderPage(scene: LiveScene): Promise<HTMLCanvasElement> {
  const { exportToSvg } = await import('@/components/ExcalidrawBoard/ExcalidrawLazy')
  const svg = await exportToSvg({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    elements: scene.elements as any,
    appState: { ...scene.appState, exportBackground: true, viewBackgroundColor: '#ffffff', exportWithDarkMode: false },
    files: scene.files,
    exportPadding: 10,
  })
  const viewBox = svg.getAttribute('viewBox') ?? ''
  if (!viewBox || viewBox === '0 0 20 20') {
    throw new Error('La exportación salió vacía. Inténtalo de nuevo.')
  }
  const svgWidth = Number(svg.getAttribute('width') ?? 0)
  const svgHeight = Number(svg.getAttribute('height') ?? 0)
  const serialized = new XMLSerializer().serializeToString(svg)
  const url = URL.createObjectURL(new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' }))
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = () => reject(new Error('No se pudo rasterizar el SVG.'))
      img.src = url
    })
    const scale = 2
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.floor(svgWidth * scale) || image.naturalWidth * scale || 1200)
    canvas.height = Math.max(1, Math.floor(svgHeight * scale) || image.naturalHeight * scale || 800)
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      throw new Error('No se pudo preparar el lienzo de exportación.')
    }
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
    return canvas
  } finally {
    URL.revokeObjectURL(url)
  }
}

function fitInto(imageW: number, imageH: number): { w: number; h: number; landscape: boolean } {
  const landscape = imageW > imageH
  const [pageW, pageH] = A4_PT
  const docW = landscape ? pageH : pageW
  const docH = landscape ? pageW : pageH
  const scale = Math.min(docW / imageW, docH / imageH)
  return { w: imageW * scale, h: imageH * scale, landscape }
}

async function renderPdf(
  title: string,
  scenes: { scene: LiveScene; label: string }[],
): Promise<void> {
  const { jsPDF } = await import('jspdf')
  const prepared = scenes.filter((s) => s.scene.elements.length > 0)
  if (prepared.length === 0) {
    throw new Error('La hoja está vacía: dibuja algo antes de exportar.')
  }
  const firstCanvas = await renderPage(prepared[0].scene)
  const firstFit = fitInto(firstCanvas.width, firstCanvas.height)
  const pdf = new jsPDF({
    orientation: firstFit.landscape ? 'landscape' : 'portrait',
    unit: 'pt',
    format: 'a4',
  })
  pdf.setProperties({ title })
  const [pageW, pageH] = A4_PT
  let landscape = firstFit.landscape
  let docW = landscape ? pageH : pageW
  let docH = landscape ? pageW : pageH
  let firstPage = true
  for (const { scene } of prepared) {
    const canvas = scene === prepared[0].scene ? firstCanvas : await renderPage(scene)
    const fit = fitInto(canvas.width, canvas.height)
    if (fit.landscape !== landscape) {
      landscape = fit.landscape
      docW = landscape ? pageH : pageW
      docH = landscape ? pageW : pageH
    }
    if (!firstPage) {
      pdf.addPage([docW, docH], landscape ? 'landscape' : 'portrait')
    }
    firstPage = false
    pdf.setFillColor(255, 255, 255)
    pdf.rect(0, 0, docW, docH, 'F')
    pdf.addImage(canvas.toDataURL('image/png'), 'PNG', (docW - fit.w) / 2, (docH - fit.h) / 2, fit.w, fit.h)
  }
  pdf.save(`${sanitizeFilename(title)}.pdf`)
}

export async function exportPageToPdf(
  notebookTitle: string,
  pageIndex: number,
  scene: LiveScene,
): Promise<void> {
  await renderPdf(`${notebookTitle}-p${pageIndex + 1}`, [{ scene, label: `p${pageIndex + 1}` }])
}

export async function exportNotebookToPdf(
  notebookTitle: string,
  scenes: LiveScene[],
): Promise<void> {
  await renderPdf(
    notebookTitle,
    scenes.map((scene, index) => ({ scene, label: `p${index + 1}` })),
  )
}
