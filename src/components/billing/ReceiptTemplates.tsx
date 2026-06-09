import { formatCurrency, cn } from '@/lib/utils'
import { format } from 'date-fns'
import { QRCodeSVG } from 'qrcode.react'
import { useStore } from '@/store/useStore'

// Componente Interno: Generador del Código QR dinámico para el pie de los tickets
const PaymentQR = ({ amount, size = 60 }: { amount: number, size?: number }) => {
  const { settings } = useStore()
  const upiId = settings?.upiId || 'store@upi'
  const storeName = settings?.name || 'LOOMPOS'
  const upiLink = `upi://pay?pa=${upiId}&pn=${storeName.replace(/\s/g, '')}&am=${amount}&cu=INR`

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="p-1 bg-white border border-gray-100 rounded shadow-sm">
        <QRCodeSVG value={upiLink} size={size} level="M" />
      </div>
      <span className="text-[7px] uppercase font-bold text-gray-400">Escanear para Pagar</span>
    </div>
  )
}

interface ReceiptProps {
  order: any // Estructura de Orden proveniente de Prisma con relaciones (items y products)
}

// 1. PLANTILLA DE FACTURA FORMATO A4 (Para impresoras de oficina tradicionales)
export const A4Invoice = ({ order }: ReceiptProps) => {
  const { settings } = useStore()
  const store = settings || {
    name: 'LOOMPOS',
    address: '123 Trend Avenue, Fashion District',
    gstin: '27AAAAA0000A1Z5',
    phone: '+91 98765 43210'
  }

  return (
    <div className="bg-white text-black p-12 max-w-[800px] mx-auto min-h-[1100px] flex flex-col font-sans">
      {/* Encabezado / Datos Fiscales de la Empresa */}
      <div className="flex justify-between items-start mb-12 border-b-2 border-black pb-8">
        <div>
          <h1 className="text-4xl font-black tracking-tighter uppercase mb-2">FACTURA CON VALOR FISCAL</h1>
          <div className="text-sm space-y-1">
            <p className="font-bold text-lg">{store.name}</p>
            <p className="whitespace-pre-wrap">{store.address}</p>
            <p>NIT / RUC / GSTIN: {store.gstin}</p>
            <p>Teléfono: {store.phone}</p>
          </div>
        </div>

        <div className="text-right">
          <div className="mb-4">
             <p className="text-xs uppercase font-bold opacity-60">Fecha de Emisión</p>
             <p className="font-bold">{format(new Date(order.date), 'dd MMM yyyy, hh:mm a')}</p>
          </div>
          <div>
             <p className="text-xs uppercase font-bold opacity-60">Nro. Factura</p>
             <p className="text-2xl font-black tracking-tight">{order.invoiceNo}</p>
          </div>
        </div>
      </div>

      {/* Datos del Cliente y Método de Cobro */}
      <div className="grid grid-cols-2 gap-8 mb-12">
        <div className="bg-gray-50 p-6 rounded-xl">
           <p className="text-[10px] uppercase font-bold opacity-40 mb-2 tracking-widest">Facturado A</p>
           <p className="font-bold text-lg">{order.customerName || 'Cliente de Caja (Sin Nombre)'}</p>
           <p className="text-sm opacity-60">Teléfono: {order.customerMobile || 'N/A'}</p>
        </div>
        <div className="bg-gray-50 p-6 rounded-xl flex flex-col justify-center">
           <p className="text-[10px] uppercase font-bold opacity-40 mb-1 tracking-widest">Forma de Pago</p>
           <p className="font-bold uppercase tracking-tight">{order.paymentMethod === 'CASH' ? 'Efectivo' : order.paymentMethod === 'CARD' ? 'Tarjeta' : 'Transferencia QR / UPI'}</p>
        </div>
      </div>

      {/* Tabla Principal de Ítems */}
      <div className="flex-1">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b-2 border-black text-xs uppercase font-bold">
              <th className="py-4">Descripción del Artículo</th>
              <th className="py-4 text-center">Cant.</th>
              <th className="py-4 text-right">Precio Unit.</th>
              <th className="py-4 text-center">Impuesto %</th>
              <th className="py-4 text-right">Monto Total</th>
            </tr>
          </thead>
          <tbody className="text-sm">
            {order.items.map((item: any, idx: number) => (
              <tr key={idx} className="border-b border-gray-100 italic">
                <td className="py-4">
                  <p className="font-bold not-italic">{item.product.name}</p>
                  <p className="text-xs opacity-60 uppercase font-mono">SKU: {item.product.sku} | Talla: {item.product.size || 'N/A'}</p>
                </td>
                <td className="py-4 text-center">{item.quantity}</td>
                <td className="py-4 text-right">{formatCurrency(item.price)}</td>
                <td className="py-4 text-center">{item.product.gst}%</td>
                <td className="py-4 text-right font-bold">{formatCurrency(item.price * item.quantity)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Totales y Secciones de Firma / Cláusulas Legales */}
      <div className="mt-12 border-t-2 border-black pt-8">
        <div className="flex justify-end">
          <div className="w-64 space-y-3">
            <div className="flex justify-between text-sm">
              <span className="opacity-60">Subtotal</span>
              <span>{formatCurrency(order.totalAmount - order.gstAmount)}</span>
            </div>
            <div className="flex justify-between text-sm pb-3 border-b border-gray-100">
              <span className="opacity-60">Impuestos Totales</span>
              <span>{formatCurrency(order.gstAmount)}</span>
            </div>
            <div className="flex justify-between text-xl font-black tracking-tighter">
              <span>TOTAL NETO</span>
              <span>{formatCurrency(order.totalAmount)}</span>
            </div>
          </div>
        </div>
        
        <div className="mt-20 flex justify-between items-end">
          <div className="flex gap-8 items-end">
            <div className="text-[10px] opacity-40 leading-tight">
              <p className="font-bold">TÉRMINOS Y CONDICIONES</p>
              <p>1. La mercancía vendida no está sujeta a cambios en efectivo.</p>
              <p>2. No se realizan cambios ni reclamos sin el comprobante físico.</p>
              <p>3. Sujeto a las normativas de la jurisdicción comercial local.</p>
            </div>
            <PaymentQR amount={order.totalAmount} size={70} />
          </div>
          <div className="text-center border-t border-black w-48 pt-2">
            <p className="text-xs font-bold uppercase">Firma Autorizada</p>
          </div>
        </div>
      </div>
    </div>
  )
}

// 2. PLANTILLA DE TICKET TÉRMICO (Para impresoras de rodillo de 80mm)
export const ThermalReceipt = ({ order }: ReceiptProps) => {
  const { settings } = useStore()
  const store = settings || {
    name: 'LOOMPOS',
    address: '123 Trend Avenue, Fashion District',
    gstin: '27AAAAA0000A1Z5',
    phone: '+91 98765 43210'
  }

  return (
    <div className="bg-white text-black p-4 w-[80mm] mx-auto font-mono text-xs leading-tight">
      {/* Datos del Comercio */}
      <div className="text-center mb-4 space-y-1">
        <h2 className="text-lg font-bold uppercase tracking-tighter">{store.name}</h2>
        <p className="whitespace-pre-wrap">{store.address}</p>
        <p>NIT/RUC: {store.gstin}</p>
        <p>Tel: {store.phone}</p>
      </div>

      {/* Bloque divisorio de Control de Facturación */}
      <div className="border-y border-dashed border-black py-2 mb-2 flex justify-between uppercase">
        <span>Fact: {order.invoiceNo}</span>
        <span>{format(new Date(order.date), 'dd/MM/yy HH:mm')}</span>
      </div>

      {/* Lista Desglosada de Ítems Vendidos */}
      <div className="mb-4">
        {order.items.map((item: any, idx: number) => (
          <div key={idx} className="mb-2">
             <div className="flex justify-between font-bold">
                <span>{item.product.name}</span>
                <span>{formatCurrency(item.price * item.quantity)}</span>
             </div>
             <div className="flex justify-between opacity-70 text-[10px]">
                <span>{item.quantity} und. x {formatCurrency(item.price)}</span>
                <span>Imp.: {item.product.gst}%</span>
             </div>
          </div>
        ))}
      </div>

      {/* Resumen de Valores de Caja */}
      <div className="border-t border-dashed border-black pt-2 space-y-1">
         <div className="flex justify-between">
            <span>SUBTOTAL</span>
            <span>{formatCurrency(order.totalAmount - order.gstAmount)}</span>
         </div>
         <div className="flex justify-between">
            <span>TOTAL IMPUESTOS</span>
            <span>{formatCurrency(order.gstAmount)}</span>
         </div>
         <div className="flex justify-between text-lg font-bold">
            <span>TOTAL A PAGAR</span>
            <span>{formatCurrency(order.totalAmount)}</span>
         </div>
      </div>

      {/* Despedida del Ticket y Código de Pago QR */}
      <div className="mt-4 text-center border-t border-dashed border-black pt-4 space-y-4">
         <div className="flex justify-center">
            <PaymentQR amount={order.totalAmount} size={100} />
         </div>
         <div className="space-y-1">
            <p className="uppercase tracking-widest font-bold text-[10px]">¡Muchas Gracias!</p>
            <p className="text-[9px]">Vuelva pronto para conocer nuevas tendencias</p>
         </div>
      </div>
    </div>
  )
}