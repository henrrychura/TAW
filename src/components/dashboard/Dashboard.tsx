import React, { useEffect, useState } from 'react'
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area 
} from 'recharts'
import { 
  TrendingUp, Users, ShoppingBag, DollarSign, ArrowUpRight, ArrowDownRight, 
  Wallet, QrCode, CreditCard, Clock
} from 'lucide-react'
import { formatCurrency, cn } from '@/lib/utils'
import { format } from 'date-fns'
import EndOfDaySummary from './EndOfDaySummary'

export default function Dashboard() {
  const [summary, setSummary] = useState<any>(null)
  const [salesData, setSalesData] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showEOD, setShowEOD] = useState(false)

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Ejecución en paralelo de las consultas HTTP de analítica de la tienda para optimizar la carga inicial
        const [sumRes, salesRes] = await Promise.all([
          fetch('/api/analytics/summary'),
          fetch('/api/analytics/sales')
        ])
        const sumData = await sumRes.json()
        const sales = await salesRes.json()
        
        setSummary(sumData)
        setSalesData(sales)
      } catch (error) {
        console.error('Error al recuperar las métricas del panel de control:', error)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  // Pantalla de carga (Skeleton simple) que se muestra mientras se resuelven las APIs de analítica
  if (loading) {
    return <div className="p-8 animate-pulse text-muted-foreground uppercase tracking-widest font-black">Cargando Inteligencia de Datos...</div>
  }

  // Estructura de mapeo para las tarjetas superiores de rendimiento comercial
  const stats = [
    { 
      label: "Ingresos de Hoy", 
      value: formatCurrency(summary?.revenue || 0), 
      icon: DollarSign, 
      color: "text-emerald-500", 
      bg: "bg-emerald-500/10",
      trend: "+12.5%",
      isPositive: true
    },
    { 
      label: "Ventas Totales", 
      value: summary?.orders || 0, 
      icon: ShoppingBag, 
      color: "text-primary", 
      bg: "bg-primary/10",
      trend: "+3 esta hora",
      isPositive: true
    },
    { 
      label: "Impuestos Totales", 
      value: formatCurrency(summary?.gst || 0), 
      icon: TrendingUp, 
      color: "text-blue-500", 
      bg: "bg-blue-500/10",
      trend: "Pasivo Fiscal",
      isPositive: null
    },
  ]

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto font-sans">
      {/* Encabezado General */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Panel de Control</h1>
          <p className="text-muted-foreground text-xs font-medium">Métricas de rendimiento operativo en tiempo real</p>
        </div>
        <div className="bg-card px-3.5 py-1.5 rounded-md border border-border text-[10px] font-bold uppercase tracking-wider flex items-center gap-2">
           <Clock size={12} className="text-muted-foreground" />
           {format(new Date(), 'dd MMM yyyy')}
        </div>
      </div>

      {/* Grilla de Tarjetas Estadísticas Principales */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {stats.map((s, idx) => (
          <div key={idx} className="bg-card p-5 rounded-md border border-border shadow-sm hover:shadow transition-all group">
            <div className="flex justify-between items-start mb-3">
               <div className={cn("p-2 rounded bg-secondary border border-border", s.color)}>
                  <s.icon size={18} />
               </div>
               {s.isPositive !== null && (
                 <div className={cn(
                   "flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[9px] font-bold tracking-wider uppercase",
                   s.isPositive ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" : "bg-red-500/10 text-red-600 dark:text-red-400"
                 )}>
                    {s.isPositive ? <ArrowUpRight size={10} /> : <ArrowDownRight size={10} />}
                    {s.trend}
                 </div>
               )}
            </div>
            <div>
               <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider mb-0.5">{s.label}</p>
               <h3 className="text-2xl font-bold tracking-tight">{s.value}</h3>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Gráfico de Línea de Tiempo / Flujo de Ingresos */}
        <div className="lg:col-span-2 bg-card p-6 rounded-md border border-border shadow-sm">
           <div className="flex justify-between items-center mb-6">
              <div>
                 <h2 className="text-sm font-bold uppercase tracking-wider">Flujo de Ingresos</h2>
                 <p className="text-[10px] text-muted-foreground font-medium">Actividad comercial de los últimos 7 días</p>
              </div>
              <div className="flex gap-2">
                 <div className="flex items-center gap-1.5 px-2.5 py-0.5 bg-secondary border border-border rounded-full text-[9px] font-bold text-muted-foreground uppercase">
                    <TrendingUp size={10} /> Tendencia
                 </div>
              </div>
           </div>
           
           <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                 <AreaChart data={salesData}>
                    <defs>
                       <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.15}/>
                          <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0}/>
                       </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="opacity-[0.05]" vertical={false} />
                    <XAxis 
                      dataKey="date" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{fill: 'currentColor', fontSize: 9, fontWeight: 500}}
                      tickFormatter={(str) => format(new Date(str), 'eee')} // Formatea los nombres de los días abreviados al idioma configurado
                      dy={8}
                    />
                    <YAxis 
                      hide
                    />
                    <Tooltip 
                      contentStyle={{ backgroundColor: 'oklch(var(--color-card))', borderRadius: '6px', border: '1px solid oklch(var(--color-border))', fontSize: '11px' }}
                      labelStyle={{ fontWeight: 600, textTransform: 'uppercase', fontSize: '9px', opacity: 0.8 }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="amount" 
                      stroke="oklch(var(--color-foreground) / 0.8)" 
                      strokeWidth={2}
                      fillOpacity={1} 
                      fill="url(#colorAmount)" 
                    />
                 </AreaChart>
              </ResponsiveContainer>
           </div>
        </div>

        {/* Distribución y Arqueo por Métodos de Pago */}
        <div className="bg-card p-6 rounded-md border border-border shadow-sm flex flex-col justify-between">
           <div className="space-y-4">
              <div>
                 <h2 className="text-sm font-bold uppercase tracking-wider">Caja Registradora</h2>
                 <p className="text-[10px] text-muted-foreground font-medium">Distribución por métodos de cobro recaudados</p>
              </div>

              <div className="space-y-3 pt-2">
                 {[
                   { label: 'Efectivo', icon: Wallet, method: 'CASH', color: 'text-emerald-500' },
                   { label: 'QR / Digital', icon: QrCode, method: 'UPI', color: 'text-primary' },
                   { label: 'Tarjeta', icon: CreditCard, method: 'CARD', color: 'text-blue-500' },
                 ].map((m) => {
                   // Calcula proporcionalmente los montos y los porcentajes para dibujar las barras de progreso
                   const amount = summary?.paymentBreakdown?.find((p: any) => p.paymentMethod === m.method)?._sum?.totalAmount || 0
                   const percent = summary?.revenue ? (amount / summary.revenue) * 100 : 0

                   return (
                     <div key={m.method} className="space-y-1.5">
                       <div className="flex justify-between items-center text-xs">
                          <div className="flex items-center gap-1.5">
                             <m.icon size={12} className={m.color} />
                             <span className="text-[9px] uppercase font-bold text-muted-foreground">{m.label}</span>
                          </div>
                          <span className="font-semibold text-foreground">{formatCurrency(amount)}</span>
                       </div>
                       <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden border border-border/20">
                          <div 
                            className={cn("h-full rounded-full transition-all duration-500", m.color.replace('text', 'bg').replace('-500', '-600 dark:bg-emerald-500'))}
                            style={{ width: `${percent}%` }}
                          />
                       </div>
                     </div>
                   )
                 })}
              </div>
           </div>

           {/* Botón de Acceso al Cierre / Arqueo de Caja del Fin de Jornada */}
           <div className="pt-4 border-t border-border mt-4">
              <button 
                onClick={() => setShowEOD(true)}
                className="w-full py-2.5 rounded-md bg-secondary border border-border text-foreground hover:bg-accent font-semibold text-xs transition-all active:scale-[0.99] cursor-pointer"
              >
                 Resumen de Cierre de Caja (EOD)
              </button>
           </div>
        </div>
      </div>

      {/* Renderizado condicional del modal de cierre definitivo de día */}
      {showEOD && (
        <EndOfDaySummary 
          summary={summary} 
          onClose={() => setShowEOD(false)} 
        />
      )}
    </div>
  )
}