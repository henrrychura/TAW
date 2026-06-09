import { useState, useEffect } from 'react'
import { 
  Card, 
  CardHeader, 
  CardTitle, 
  CardContent, 
  CardFooter 
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useStore, type Product } from '@/store/useStore'
import { X, Save, RefreshCw } from 'lucide-react'

interface ProductModalProps {
  product?: Product | null
  isOpen: boolean
  onClose: () => void
  adminKey?: string
}

export default function ProductModal({ product, isOpen, onClose, adminKey }: ProductModalProps) {
  const { addProduct, updateProduct } = useStore()
  const [formData, setFormData] = useState<Omit<Product, 'id' | 'createdAt' | 'updatedAt'>>({
    name: '',
    sku: '',
    barcode: '',
    category: '',
    size: '',
    color: '',
    costPrice: 0,
    sellingPrice: 0,
    gst: 18,
    stock: 0,
    supplier: '',
  })

  useEffect(() => {
    if (product) {
      setFormData({
        name: product.name,
        sku: product.sku,
        barcode: product.barcode,
        category: product.category,
        size: product.size || '',
        color: product.color || '',
        costPrice: product.costPrice,
        sellingPrice: product.sellingPrice,
        gst: product.gst,
        stock: product.stock,
        supplier: product.supplier || '',
      })
    } else {
      const timestamp = Date.now().toString().slice(-6)
      setFormData(prev => ({
        ...prev,
        sku: `SKU-${timestamp}`,
        barcode: `BR-${timestamp}`,
      }))
    }
  }, [product])

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (product) {
      await updateProduct(product.id, formData, adminKey)
    } else {
      await addProduct(formData, adminKey)
    }
    onClose()
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? parseFloat(value) : value
    }))
  }

  const generateCodes = () => {
    const timestamp = Date.now().toString().slice(-6)
    setFormData(prev => ({
      ...prev,
      sku: `SKU-${timestamp}`,
      barcode: `BR-${timestamp}`,
    }))
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <Card className="w-full max-w-2xl border border-border bg-card shadow-lg animate-in zoom-in-95 duration-200">
        <form onSubmit={handleSubmit}>
          <CardHeader className="flex flex-row items-center justify-between border-b border-border/40 pb-4">
            <CardTitle className="text-lg font-semibold">
              {product ? 'Editar Producto' : 'Agregar Nuevo Producto'}
            </CardTitle>
            <Button variant="ghost" size="icon" onClick={onClose} type="button" className="h-8 w-8 text-muted-foreground hover:text-foreground cursor-pointer">
              <X size={16} />
            </Button>
          </CardHeader>
          
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-6">
            <div className="space-y-1.5 col-span-1 md:col-span-2">
              <label className="text-xs font-medium text-muted-foreground">Nombre del Producto</label>
              <Input name="name" value={formData.name} onChange={handleChange} required placeholder="Ej. Camisa de Seda" className="h-9 text-sm" />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-muted-foreground">SKU (Código Único)</label>
                {!product && (
                  <button type="button" onClick={generateCodes} className="text-[10px] text-muted-foreground hover:text-foreground flex items-center gap-1 cursor-pointer">
                    <RefreshCw size={10} /> Re-generar
                  </button>
                )}
              </div>
              <Input name="sku" value={formData.sku} onChange={handleChange} required className="h-9 text-sm" />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Código de Barras</label>
              <Input name="barcode" value={formData.barcode} onChange={handleChange} required className="h-9 text-sm" />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Categoría</label>
              <Input name="category" value={formData.category} onChange={handleChange} required placeholder="Ej. Ropa / Indumentaria" className="h-9 text-sm" />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Nivel de Stock (Existencias)</label>
              <Input name="stock" type="number" value={formData.stock} onChange={handleChange} required className="h-9 text-sm" />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Precio de Costo</label>
              <Input name="costPrice" type="number" step="0.01" value={formData.costPrice} onChange={handleChange} required className="h-9 text-sm" />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Precio de Venta</label>
              <Input name="sellingPrice" type="number" step="0.01" value={formData.sellingPrice} onChange={handleChange} required className="h-9 text-sm" />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Impuesto / IVA (%)</label>
              <Input name="gst" type="number" value={formData.gst} onChange={handleChange} required className="h-9 text-sm" />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Proveedor</label>
              <Input name="supplier" value={formData.supplier || ''} onChange={handleChange} placeholder="Nombre del distribuidor" className="h-9 text-sm" />
            </div>
          </CardContent>

          <CardFooter className="flex justify-end gap-2 border-t border-border/40 pt-4 pb-6 px-6">
            <Button variant="outline" type="button" onClick={onClose} className="h-9 text-xs cursor-pointer">Cancelar</Button>
            <Button variant="default" type="submit" className="gap-2 h-9 text-xs cursor-pointer">
              <Save size={14} />
              {product ? 'Actualizar' : 'Guardar Producto'}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}