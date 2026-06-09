import { useState, useMemo } from 'react'
import { Printer, Receipt, Wallet, CreditCard, QrCode, FileText } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card'
import { useStore } from '@/store/useStore'
import { formatCurrency, cn } from '@/lib/utils'
import PrintReceiptPortal from './PrintReceiptPortal'
import PaymentModal from './PaymentModal'

export default function BillingSummary() {
  // Estado global extraído de Zustand
  const { cart, clearCart, user } = useStore()
  
  // Estados locales para controlar el tipo de impresión, modales y datos del cliente
  const [receiptType, setReceiptType] = useState<'A4' | 'Thermal'>('Thermal') // Tipo de ticket (A4 u 80mm)
  const [lastOrder, setLastOrder] = useState<any>(null) // Almacena la última orden realizada con éxito
  const [customerName, setCustomerName] = useState('') // Nombre del cliente
  const [customerMobile, setCustomerMobile] = useState('') // Teléfono celular del cliente
  const [showPaymentModal, setShowPaymentModal] = useState(false) // Controla el modal de QR / UPI
  const [isProcessing, setIsProcessing] = useState(false) // Estado de carga al procesar la venta
  const [paymentMethod, setPaymentMethod] = useState<string>('CASH') // Método seleccionado (Efectivo por defecto)

  // Memoriza los cálculos financieros de la canasta para evitar re-renders innecesarios
  const { subtotal, gstGroups, total } = useMemo(() => {
    let sub = 0
    const groups: Record<number, number> = {}
    
    cart.forEach(item => {
      const itemSubtotal = item.price * item.quantity
      sub += itemSubtotal
      
      // Cálculo de los impuestos correspondientes por prenda
      const itemGst = (itemSubtotal * item.gst) / 100
      groups[item.gst] = (groups[item.gst] || 0) + itemGst
    })
    
    const gstTotal = Object.values(groups).reduce((acc, val) => acc + val, 0)
    
    return {
      subtotal: sub,
      gstGroups: Object.entries(groups).map(([rate, amount]) => ({
        rate: Number(rate),
        amount
      })),
      total: sub + gstTotal
    }
  }, [cart])

  // Valida el flujo del Checkout según el método de pago elegido
  const handleCheckout = () => {
    if (cart.length === 0) return
    if (paymentMethod === 'UPI') {
      // Si es pago digital con QR (UPI), abre primero el modal de confirmación
      setShowPaymentModal(true)
    } else {
      // Si es efectivo o tarjeta, completa la venta directamente
      completeOrder(paymentMethod)
    }
  }

  // Envía la información de la venta a la base de datos (Backend API)
  const completeOrder = async (method: string) => {
    setIsProcessing(true)
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          totalAmount: total,
          gstAmount: total - subtotal,
          paymentMethod: method, 
          customerName: customerName || null,
          customerMobile: customerMobile || null,
          userId: user?.id,
          items: cart.map(item => ({
            productId: item.productId,
            quantity: item.quantity,
            price: item.price
          }))
        })
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Error al procesar la venta')
      }

      const orderData = await response.json()
      setLastOrder(orderData) // Dispara el portal de impresión del recibo
      setCustomerName('')
      setCustomerMobile('')
      setShowPaymentModal(false)
      setPaymentMethod('CASH')
      clearCart() // Vacía el carrito de compras para la siguiente venta
    } catch (error: any) {
      console.error('Error en el checkout:', error)
      alert(`Error: ${error.message}`)
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <>
      <Card className="h-full flex flex-col border border-border shadow-sm bg-card rounded-md overflow-hidden font-sans">
        {/* Cabecera del Resumen */}
        <CardHeader className="border-b border-border pb-3 shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-secondary rounded text-foreground border border-border">
                <Receipt size={16} />
              </div>
              <CardTitle className="text-sm font-bold uppercase tracking-wider">Resumen del Pedido</CardTitle>
            </div>
            
            {/* Interruptor (Toggle) para elegir el formato de impresión */}
            <div className="flex bg-secondary p-0.5 rounded border border-border scale-90">
               <button 
                 onClick={() => setReceiptType('A4')}
                 className={cn(
                   "flex items-center gap-1 px-2 py-1 rounded text-[8px] font-bold uppercase tracking-wider transition-all",
                   receiptType === 'A4' ? "bg-card text-foreground border border-border shadow-sm" : "text-muted-foreground"
                 )}
               >
                 <FileText size={10} /> A4
               </button>
               <button 
                 onClick={() => setReceiptType('Thermal')}
                 className={cn(
                   "flex items-center gap-1 px-2 py-1 rounded text-[8px] font-bold uppercase tracking-wider transition-all",
                   receiptType === 'Thermal' ? "bg-card text-foreground border border-border shadow-sm" : "text-muted-foreground"
                 )}
               >
                 <Receipt size={10} /> 80mm
               </button>
            </div>
          </div>
        </CardHeader>
      
      <CardContent className="flex-1 overflow-y-auto p-4 space-y-4 shrink-0 custom-scrollbar">
        {/* Formulario de información opcional del Cliente */}
        <div className="space-y-2 pb-1">
           <span className="text-[9px] text-muted-foreground uppercase font-bold tracking-wider">Datos del Cliente</span>
           <div className="grid grid-cols-1 gap-2">
             <input 
               type="text" 
               placeholder="Nombre del Cliente"
               value={customerName}
               onChange={(e) => setCustomerName(e.target.value)}
               className="w-full bg-accent/10 border border-border px-3 py-1.5 rounded-md text-xs placeholder:text-muted-foreground/40 focus:outline-none focus:border-primary transition-all"
             />
             <input 
               type="text" 
               placeholder="Número de Celular"
               value={customerMobile}
               onChange={(e) => setCustomerMobile(e.target.value)}
               className="w-full bg-accent/10 border border-border px-3 py-1.5 rounded-md text-xs placeholder:text-muted-foreground/40 focus:outline-none focus:border-primary transition-all"
             />
           </div>
        </div>

        {/* desglose de cuentas financieras */}
        <div className="space-y-2">
          <div className="flex justify-between text-xs text-muted-foreground uppercase tracking-wider font-semibold">
            <span>Subtotal</span>
            <span className="text-foreground">{formatCurrency(subtotal)}</span>
          </div>
          
          {/* Desglose dinámico de impuestos */}
          <div className="space-y-1 pt-1.5 border-t border-border">
            <span className="text-[9px] text-muted-foreground uppercase font-bold tracking-wider">Desglose de Impuestos</span>
            {gstGroups.length > 0 ? (
              gstGroups.map(group => (
                <div key={group.rate} className="flex justify-between text-[11px] text-muted-foreground">
                  <span>Impuesto ({group.rate}%)</span>
                  <span>{formatCurrency(group.amount)}</span>
                </div>
              ))
            ) : (
                <div className="text-[11px] text-muted-foreground italic">No aplican impuestos</div>
            )}
          </div>
        </div>

        {/* Total Neto Neto a pagar */}
        <div className="space-y-2 pt-4 border-t border-border">
           <div className="flex items-center justify-between">
              <span className="text-sm font-bold uppercase tracking-wider text-foreground">Total a Pagar</span>
              <span className="text-2xl font-bold text-foreground tracking-tight tabular-nums">
                {formatCurrency(total)}
              </span>
           </div>
        </div>

        {/* Selector de Modos de Pago */}
        <div className="space-y-2 pt-2">
           <span className="text-[9px] text-muted-foreground uppercase font-bold tracking-wider">Método de Pago</span>
           <div className="grid grid-cols-3 gap-2">
             <Button 
               variant="outline" 
               onClick={() => setPaymentMethod('CASH')}
               className={cn(
                 "flex-col h-12 gap-1 border transition-all rounded-md cursor-pointer",
                 paymentMethod === 'CASH' ? "bg-secondary border-foreground text-foreground" : "border-border text-muted-foreground hover:text-foreground"
               )}
             >
                 <Wallet size={14} />
                 <span className="text-[8px] uppercase font-bold">Efectivo</span>
             </Button>
             <Button 
               variant="outline" 
               onClick={() => setPaymentMethod('UPI')}
               className={cn(
                 "flex-col h-12 gap-1 border transition-all rounded-md cursor-pointer",
                 paymentMethod === 'UPI' ? "bg-secondary border-foreground text-foreground" : "border-border text-muted-foreground hover:text-foreground"
               )}
             >
                 <QrCode size={14} />
                 <span className="text-[8px] uppercase font-bold">Transferencia / QR</span>
             </Button>
             <Button 
               variant="outline" 
               onClick={() => setPaymentMethod('CARD')}
               className={cn(
                 "flex-col h-12 gap-1 border transition-all rounded-md cursor-pointer",
                 paymentMethod === 'CARD' ? "bg-secondary border-foreground text-foreground" : "border-border text-muted-foreground hover:text-foreground"
               )}
             >
                 <CreditCard size={14} />
                 <span className="text-[8px] uppercase font-bold">Tarjeta</span>
             </Button>
           </div>
        </div>
      </CardContent>

      {/* Botón de acción principal en el pie de la tarjeta */}
      <CardFooter className="p-4 pt-0 border-t border-border shrink-0 bg-secondary/30">
        <Button 
          size="lg" 
          disabled={cart.length === 0}
          onClick={handleCheckout}
          className={cn(
            "w-full h-11 text-sm font-semibold uppercase tracking-wider transition-all active:scale-[0.99] rounded-md cursor-pointer bg-primary text-primary-foreground hover:opacity-90 shadow-sm",
            cart.length === 0 && "opacity-50 grayscale"
          )}
        >
          <Printer size={16} className="mr-2" />
          Completar Venta
        </Button>
      </CardFooter>
      </Card>

      {/* Renderizado condicional del Portal de Impresión */}
      {lastOrder && (
        <PrintReceiptPortal 
          order={lastOrder} 
          type={receiptType} 
          onClose={() => setLastOrder(null)} 
        />
      )}

      {/* Renderizado condicional del Modal de Confirmación para QR */}
      {showPaymentModal && (
        <PaymentModal
          amount={total}
          method={paymentMethod}
          onConfirm={() => completeOrder(paymentMethod)}
          onCancel={() => setShowPaymentModal(false)}
          isProcessing={isProcessing}
        />
      )}
    </>
  )
}