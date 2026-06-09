import React, { useState, useEffect } from 'react'
import { Store, MapPin, Hash, Phone, CreditCard, Save, ShieldAlert } from 'lucide-react'
import { useStore } from '@/store/useStore'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export default function SettingsPage() {
  const { settings, updateSettings, user, changePassword } = useStore()
  
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    gstin: '',
    upiId: '',
    phone: '',
    cashierPassword: ''
  })
  
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  })
  
  const [isChangingPassword, setIsChangingPassword] = useState(false)
  const [passwordMessage, setPasswordMessage] = useState({ type: '', text: '' })
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (settings) {
      setFormData({
        name: settings.name || '',
        address: settings.address || '',
        gstin: settings.gstin || '',
        upiId: settings.upiId || '',
        phone: settings.phone || '',
        cashierPassword: settings.cashierPassword || ''
      })
    }
  }, [settings])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    await updateSettings(formData)
    setIsSaving(false)
  }

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordMessage({ type: 'error', text: 'Las contraseñas no coinciden' })
      return
    }

    setIsChangingPassword(true)
    setPasswordMessage({ type: '', text: '' })
    
    const result = await changePassword(user.employeeId, passwordForm.currentPassword, passwordForm.newPassword)
    
    if (result.success) {
      setPasswordMessage({ type: 'success', text: 'Contraseña actualizada con éxito' })
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
    } else {
      setPasswordMessage({ type: 'error', text: result.error || 'Error al actualizar la contraseña' })
    }
    setIsChangingPassword(false)
  }

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground mb-1">Configuración de la Tienda</h1>
        <p className="text-sm text-muted-foreground">Configura los detalles comerciales y credenciales de tu negocio</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-6">
          
          {/* Formulario Principal de Configuración */}
          <form onSubmit={handleSubmit} className="space-y-6 bg-card p-6 rounded-lg border border-border shadow-sm">
            <div className="grid grid-cols-1 gap-6">
              
              {/* Nombre de la Tienda */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Nombre de la Tienda</label>
                <div className="relative group">
                  <Store className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full bg-background border border-border h-10 pl-10 pr-4 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                    placeholder="Introduce el nombre de la tienda"
                    required
                  />
                </div>
              </div>

              {/* Dirección */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Dirección Comercial</label>
                <div className="relative group">
                  <MapPin className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                  <textarea
                    value={formData.address}
                    onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
                    className="w-full bg-background border border-border min-h-[100px] pl-10 pr-4 py-2.5 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all resize-none"
                    placeholder="Introduce la dirección completa"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {/* GSTIN / NIT */}
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">GSTIN / Identificación Fiscal</label>
                  <div className="relative group">
                    <Hash className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      type="text"
                      value={formData.gstin}
                      onChange={(e) => setFormData(prev => ({ ...prev, gstin: e.target.value }))}
                      className="w-full bg-background border border-border h-10 pl-10 pr-4 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                      placeholder="Introduce el identificador fiscal"
                      required
                    />
                  </div>
                </div>

                {/* Teléfono */}
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">Teléfono de Contacto</label>
                  <div className="relative group">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      type="text"
                      value={formData.phone}
                      onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                      className="w-full bg-background border border-border h-10 pl-10 pr-4 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                      placeholder="Introduce el número de teléfono"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* ID UPI / Cuenta de Pago */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">ID UPI / Datos de Pago</label>
                <div className="relative group">
                  <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="text"
                    value={formData.upiId}
                    onChange={(e) => setFormData(prev => ({ ...prev, upiId: e.target.value }))}
                    className="w-full bg-background border border-border h-10 pl-10 pr-4 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all font-mono"
                    placeholder="Introduce el ID de pago (ej. tienda@upi)"
                    required
                  />
                </div>
              </div>

              {/* Sección de Seguridad (Contraseña Global de Cajero) */}
              <div className="pt-6 border-t border-border/40 space-y-4">
                <div className="flex items-center gap-2">
                   <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                     Seguridad y Acceso
                   </span>
                   <div className="flex-1 h-px bg-border/40" />
                </div>
                
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">Contraseña Global de Cajero (OPCIONAL)</label>
                  <div className="relative group">
                    <ShieldAlert className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      type="text"
                      value={formData.cashierPassword}
                      onChange={(e) => setFormData(prev => ({ ...prev, cashierPassword: e.target.value }))}
                      className="w-full bg-background border border-border h-10 pl-10 pr-4 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all font-mono"
                      placeholder="Asigna una contraseña compartida para los cajeros"
                    />
                  </div>
                  <p className="text-[11px] text-muted-foreground italic">Si se define, cualquier cajero activo podrá usar esta contraseña para iniciar sesión.</p>
                </div>
              </div>
            </div>

            <Button 
              type="submit" 
              variant="default" 
              className="w-full h-10 text-sm font-medium"
              disabled={isSaving}
            >
              <Save size={16} className="mr-2" />
              {isSaving ? 'Guardando Cambios...' : 'Guardar Configuración'}
            </Button>
          </form>

          {/* Sección de Cambio de Contraseña Individual */}
          <form onSubmit={handlePasswordChange} className="space-y-6 bg-card p-6 rounded-lg border border-border shadow-sm">
            <div className="space-y-1">
               <h3 className="text-base font-semibold tracking-tight text-foreground">Credenciales de Seguridad</h3>
               <p className="text-xs text-muted-foreground">Gestiona tu contraseña personal</p>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Contraseña Actual</label>
                <input
                  type="password"
                  value={passwordForm.currentPassword}
                  onChange={(e) => setPasswordForm(prev => ({ ...prev, currentPassword: e.target.value }))}
                  className="w-full bg-background border border-border h-10 px-3 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">Nueva Contraseña</label>
                  <input
                    type="password"
                    value={passwordForm.newPassword}
                    onChange={(e) => setPasswordForm(prev => ({ ...prev, newPassword: e.target.value }))}
                    className="w-full bg-background border border-border h-10 px-3 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">Confirmar Nueva Contraseña</label>
                  <input
                    type="password"
                    value={passwordForm.confirmPassword}
                    onChange={(e) => setPasswordForm(prev => ({ ...prev, confirmPassword: e.target.value }))}
                    className="w-full bg-background border border-border h-10 px-3 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                    required
                  />
                </div>
              </div>

              {passwordMessage.text && (
                <div className={cn(
                  "p-3 rounded-md text-xs font-medium",
                  passwordMessage.type === 'success' 
                    ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20" 
                    : "bg-destructive/10 text-destructive border border-destructive/20"
                )}>
                  {passwordMessage.text}
                </div>
              )}

              <Button 
                type="submit"
                variant="outline"
                className="w-full h-10 text-sm font-medium"
                disabled={isChangingPassword}
              >
                {isChangingPassword ? 'Actualizando...' : 'Cambiar Contraseña'}
              </Button>
            </div>
          </form>
        </div>

        {/* Barra Lateral de Vista Previa en Vivo */}
        <div className="space-y-6">
          <div className="bg-accent/10 p-6 rounded-lg border border-border sticky top-8">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4">Vista Previa</h3>
            <div className="space-y-4 text-sm">
              <div>
                <p className="text-[10px] uppercase text-muted-foreground font-medium mb-1">Logo del Encabezado</p>
                <p className="text-lg font-semibold text-foreground tracking-tight uppercase">
                  {formData.name ? formData.name.slice(0, 4) : 'TIEN'}
                  <span className="text-muted-foreground">
                    {formData.name ? formData.name.slice(4) : 'DA'}
                  </span>
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase text-muted-foreground font-medium mb-1">Dirección del Recibo</p>
                <p className="font-medium whitespace-pre-wrap text-foreground/80 break-words">
                  {formData.address || 'No se ha proporcionado dirección'}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase text-muted-foreground font-medium mb-1">Identificador Fiscal</p>
                <p className="font-mono font-semibold text-foreground">
                  {formData.gstin || 'NO ESPECIFICADO'}
                </p>
              </div>
            </div>
          </div>
          
          <div className="bg-accent/5 p-6 rounded-lg border border-border/60">
             <p className="text-xs text-muted-foreground leading-normal">
               Nota: Estos detalles aparecerán en todas las facturas impresas y recibos digitales generados por el sistema.
             </p>
          </div>
        </div>

      </div>
    </div>
  )
}