import { useState, useRef, useEffect } from 'react'
import { ScanBarcode } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { useStore } from '@/store/useStore'
import { cn } from '@/lib/utils'

export default function ScannerInput() {
  const [value, setValue] = useState('')
  const [isError, setIsError] = useState(false)
  const [showDropdown, setShowDropdown] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const inputRef = useRef<HTMLInputElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)
  
  const { addByBarcode, products, addToCart } = useStore()

  // Filtra los productos localmente basándose en el término de búsqueda
  const query = value.trim().toLowerCase()
  const filteredProducts = query
    ? products.filter(p =>
        p.name.toLowerCase().includes(query) ||
        p.sku.toLowerCase().includes(query) ||
        p.barcode.toLowerCase().includes(query)
      )
    : []

  // Reinicia el índice de navegación por teclado cada vez que cambia el texto
  useEffect(() => {
    setActiveIndex(-1)
  }, [value])

  // Desplaza automáticamente el scroll para mantener visible el producto activo del menú desplegable
  useEffect(() => {
    if (activeIndex >= 0 && dropdownRef.current) {
      const activeEl = dropdownRef.current.children[activeIndex] as HTMLElement
      if (activeEl) {
        activeEl.scrollIntoView({
          block: 'nearest',
          behavior: 'auto'
        })
      }
    }
  }, [activeIndex])

  // Auto-foco en el input al montar el componente y re-foco automático cada 10 segundos para no perder lecturas de pistola
  useEffect(() => {
    const focus = () => inputRef.current?.focus()
    focus()
    const interval = setInterval(focus, 10000)
    return () => clearInterval(interval)
  }, [])

  // Cierra el menú desplegable si se hace clic fuera del buscador o de la lista
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current && 
        !dropdownRef.current.contains(e.target as Node) && 
        !inputRef.current?.contains(e.target as Node)
      ) {
        setShowDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Maneja el flujo de agregación al presionar Enter en el formulario o disparar la lectura del escáner
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const term = value.trim()
    if (!term) return

    // 1. Comprobación rápida: Verifica si hay coincidencia exacta de código de barras/SKU en la caché local
    const exactLocalMatch = products.find(p => p.barcode === term || p.sku === term)
    if (exactLocalMatch) {
      addToCart(exactLocalMatch)
      setValue('')
      setIsError(false)
      setShowDropdown(false)
      return
    }

    // 2. Alternativa secundaria: Intenta buscar en el servidor/base de datos por código de barras
    const success = await addByBarcode(term)
    if (success) {
      setValue('')
      setIsError(false)
      setShowDropdown(false)
      return
    }

    // 3. Último recurso: Si el menú desplegable tiene ítems coincidentes por texto, selecciona el primero
    if (filteredProducts.length > 0) {
      addToCart(filteredProducts[0])
      setValue('')
      setIsError(false)
      setShowDropdown(false)
      return
    }

    // Si todo falla, marca error de producto no encontrado
    setIsError(true)
  }

  // Permite navegar por la lista de resultados usando las flechas del teclado y seleccionar con Enter
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showDropdown || filteredProducts.length === 0) return

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex(prev => (prev + 1) % filteredProducts.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex(prev => (prev - 1 + filteredProducts.length) % filteredProducts.length)
    } else if (e.key === 'Escape') {
      setShowDropdown(false)
      setActiveIndex(-1)
    } else if (e.key === 'Enter') {
      if (activeIndex >= 0 && activeIndex < filteredProducts.length) {
        e.preventDefault()
        handleSelectProduct(filteredProducts[activeIndex])
      }
    }
  }

  const handleInputChange = (val: string) => {
    setValue(val)
    if (isError) setIsError(false)
    setShowDropdown(true)
  }

  const handleSelectProduct = (product: any) => {
    addToCart(product)
    setValue('')
    setIsError(false)
    setShowDropdown(false)
  }

  return (
    <div className="relative group font-sans">
      <form onSubmit={handleSubmit} className="relative">
        {/* Icono del Escáner con animación de pulso */}
        <div className={cn(
          "absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5 transition-colors",
          isError ? "text-destructive" : "text-muted-foreground group-focus-within:text-primary"
        )}>
          <ScanBarcode size={16} className={cn(!isError && "animate-pulse")} />
        </div>
        
        {/* Barra de Entrada Principal */}
        <Input
          ref={inputRef}
          value={value}
          onChange={(e) => handleInputChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => setShowDropdown(true)}
          placeholder="Escanea el código de barras o escribe el SKU / palabra clave..."
          className={cn(
            "pl-10 h-10 bg-card transition-all rounded-md text-sm font-medium tracking-tight",
            isError 
              ? "border-destructive bg-destructive/5 animate-shake" 
              : "border-border hover:border-primary/40 focus:border-primary/60"
          )}
        />
        
        {/* Etiqueta de Estado en la esquina derecha */}
        <div className="absolute right-3 top-1/2 -translate-y-1/2">
          <div className={cn(
            "px-2 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider border transition-colors",
            isError 
              ? "bg-destructive/10 text-destructive border-destructive/20" 
              : "bg-muted text-muted-foreground border-border"
          )}>
            {isError ? 'No Encontrado' : 'Listo'}
          </div>
        </div>
      </form>

      {/* Menú Desplegable con Resultados Coincidentes */}
      {showDropdown && filteredProducts.length > 0 && (
        <div 
          ref={dropdownRef}
          className="absolute top-11 left-0 right-0 bg-card border border-border rounded-md shadow-lg z-50 max-h-60 overflow-y-auto custom-scrollbar"
        >
          {filteredProducts.map((product, index) => (
            <button
              key={product.id}
              type="button"
              onClick={() => handleSelectProduct(product)}
              className={cn(
                "w-full flex items-center justify-between px-4 py-2.5 text-left transition-colors border-b border-border/10 last:border-0 cursor-pointer",
                index === activeIndex 
                  ? "bg-accent text-accent-foreground font-medium" 
                  : "hover:bg-accent/50 text-foreground"
              )}
            >
              <div className="flex flex-col min-w-0 pr-4">
                <span className="font-semibold text-xs truncate">{product.name}</span>
                <span className={cn(
                  "text-[10px] mt-0.5 font-mono",
                  index === activeIndex ? "text-accent-foreground/80" : "text-muted-foreground"
                )}>{product.sku}</span>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className={cn(
                  "text-[10px] px-1.5 py-0.5 rounded border font-medium transition-colors",
                  index === activeIndex 
                    ? "bg-accent-foreground/10 text-accent-foreground border-accent-foreground/20" 
                    : "bg-secondary text-foreground border-border"
                )}>
                  Cant: {product.stock}
                </span>
                <span className={cn(
                  "font-semibold text-xs transition-colors",
                  index === activeIndex ? "text-accent-foreground" : "text-primary"
                )}>
                  ₹{product.sellingPrice.toFixed(2)}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}