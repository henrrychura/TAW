import { useEffect, useRef } from 'react'
import bwipjs from 'bwip-js'
import { cn } from '@/lib/utils'

interface BarcodeViewProps {
  value: string
  width?: number
  height?: number
  className?: string
}

export default function BarcodeView({ value, width = 100, height = 10, className }: BarcodeViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (canvasRef.current && value) {
      try {
        // Renderiza el código de barras directamente sobre el elemento Canvas del DOM
        (bwipjs as any).toCanvas(canvasRef.current, {
          bcid: 'code128',       // Tipo de codificación estándar (Code 128) para alta densidad de datos
          text: value,           // Texto o cadena numérica a encriptar en las barras
          scale: 2,              // Factor de escala uniforme para evitar distorsiones de rasterizado
          height: height,        // Altura de las barras verticales en milímetros (mm)
          includetext: false,    // Oculta el texto legible por humanos (se maneja nativamente por fuera)
          textxalign: 'center',  // Alineación horizontal del texto en caso de activarse
        })
      } catch (e) {
        console.error('Error durante la generación del código de barras:', e)
      }
    }
  }, [value, height])

  return (
    <div className={cn("overflow-hidden flex items-center justify-center bg-white", className)}>
      {/* Nodo de renderizado gráfico de baja latencia */}
      <canvas ref={canvasRef} className="max-w-full h-auto" />
    </div>
  )
}