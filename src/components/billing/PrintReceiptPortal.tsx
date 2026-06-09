import { createPortal } from 'react-dom'
import { A4Invoice, ThermalReceipt } from './ReceiptTemplates'
import { useEffect, useState } from 'react'
import { hardware } from '@/lib/hardware'

interface PrintReceiptPortalProps {
  order: any // Datos de la venta/orden a imprimir
  type: 'A4' | 'Thermal' // Formato del documento
  onClose: () => void // Función para cerrar la vista previa
  autoPrint?: boolean // Disparar la impresión automática al montar el componente
}

export default function PrintReceiptPortal({ order, type, onClose, autoPrint = true }: PrintReceiptPortalProps) {
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    // 1. Inyección dinámica de estilos CSS para la impresora
    const styleId = 'receipt-print-styles'
    let styleElement = document.getElementById(styleId) as HTMLStyleElement
    
    if (!styleElement) {
      styleElement = document.createElement('style')
      styleElement.id = styleId
      document.head.appendChild(styleElement)
    }

    // Configura el tamaño de papel de la página dependiendo del formato
    const pageSize = type === 'A4' ? 'A4 portrait' : '80mm 200mm'
    
    // Reglas CSS que ocultan la aplicación web de fondo y solo dejan visible el área del ticket al imprimir
    styleElement.innerHTML = `
      @page {
        size: ${pageSize};
        margin: 0;
      }
      @media print {
        body * {
          visibility: hidden;
        }
        #receipt-print-area, #receipt-print-area * {
          visibility: visible;
        }
        #receipt-print-area {
          position: absolute;
          left: 0;
          top: 0;
          width: 100%;
        }
        aside, header, #root {
          display: none !important;
        }
      }
    `

    // 2. Pequeña ventana de tiempo para asegurar que los estilos se apliquen antes de invocar la impresora
    const timer = setTimeout(() => {
      setIsReady(true)
      if (autoPrint) {
        hardware.print() // Llama al puente nativo de impresión de la app
      }
    }, 300)

    // Limpieza al desmontar el componente (reinstaura la visualización normal de la app)
    return () => {
      clearTimeout(timer)
      if (styleElement) styleElement.innerHTML = ''
    }
  }, [type, autoPrint])

  // Utiliza un Portal de React para renderizar el nodo al final del <body> saltándose la jerarquía del DOM actual
  return createPortal(
    <div id="receipt-print-area" className="fixed inset-0 z-[9999] bg-white print:static print:z-auto h-screen overflow-auto">
      {/* Vista de pantalla flotante (Controles de previsualización ocultos en el papel final) */}
      <div className="print:hidden fixed bottom-6 left-1/2 -translate-x-1/2 z-[10000] flex gap-3 bg-zinc-950 p-2.5 rounded-md border border-white/15 shadow-xl font-sans">
         <button 
           onClick={() => hardware.print()}
           className="px-4 py-2 bg-white text-black font-semibold text-xs rounded hover:opacity-90 transition-all cursor-pointer"
         >
           Imprimir Factura
         </button>
         <button 
           onClick={onClose}
           className="px-4 py-2 bg-zinc-800 text-white font-semibold text-xs rounded hover:bg-zinc-700 transition-all cursor-pointer"
         >
           Cerrar Vista Previa
         </button>
      </div>

      {/* Contenedor del área de diseño del comprobante físico */}
      <div className="bg-gray-100 dark:bg-zinc-900 min-h-screen py-10 print:p-0 print:bg-white flex justify-center">
        {type === 'A4' ? (
          <div className="shadow-2xl print:shadow-none bg-white">
            <A4Invoice order={order} />
          </div>
        ) : (
          <div className="w-[80mm] shadow-[0_0_50px_rgba(0,0,0,0.1)] print:shadow-none bg-white border border-gray-200 print:border-none min-h-[150mm]">
            <ThermalReceipt order={order} />
          </div>
        )}
      </div>
    </div>,
    document.body // Inyección directa en la raíz del documento
  )
}