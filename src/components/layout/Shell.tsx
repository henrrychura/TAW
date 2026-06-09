import { useLocation } from 'react-router-dom'
import { cn } from '@/lib/utils'
import Sidebar from './Sidebar'
import Header from './Header'
import { useStore } from '@/store/useStore'
import { useEffect } from 'react'

interface ShellProps {
  children: React.ReactNode
}

export default function Shell({ children }: ShellProps) {
  const location = useLocation()
  const { isSidebarOpen, setSidebarOpen, theme } = useStore()
  
  // Evalúa si el usuario se encuentra en la pantalla de facturación / caja de cobro
  const isBillingScreen = location.pathname === '/billing'

  // Efecto secundario para aplicar y sincronizar el tema visual en el DOM raíz
  useEffect(() => {
    const applyTheme = (t: 'dark' | 'light' | 'system') => {
      let resolvedTheme = t;
      
      // Si está en modo sistema, resuelve dinámicamente según las variables de entorno del sistema operativo
      if (t === 'system') {
        resolvedTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      }
      
      // Inyección o remoción de la clase 'dark' en la etiqueta HTML raíz (Tailwind CSS)
      if (resolvedTheme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    };

    applyTheme(theme);

    // Escucha activa (Listener) para detectar si el usuario cambia el tema en su sistema operativo en tiempo real
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => {
      if (theme === 'system') applyTheme('system');
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [theme])

  // Ocultado automático de la barra lateral al entrar al módulo de facturación para maximizar el espacio de trabajo
  useEffect(() => {
    if (isBillingScreen) {
      setSidebarOpen(false)
    }
  }, [isBillingScreen, setSidebarOpen])

  return (
    <div className="min-h-screen bg-background font-sans selection:bg-primary/20 selection:text-primary">
      {/* Barra Lateral de Navegación (Sidebar) - Se mantiene renderizada para cambios ágiles de pestaña */}
      <Sidebar />

      {/* Área de Contenido Principal Dinámico */}
      <div 
        className={cn(
          "transition-all duration-300 min-h-screen",
          isSidebarOpen ? "pl-64" : "pl-20"
        )}
      >
        <Header />
        
        <main className="relative z-10">
          {/* Contenedor adaptativo con ancho máximo controlado y animaciones de entrada fluidas */}
          <div className="max-w-[1600px] mx-auto p-4 md:p-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}