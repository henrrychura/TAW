import { motion } from 'framer-motion'
import { ReactNode } from 'react'

interface PageWrapperProps {
  children: ReactNode
}

export default function PageWrapper({ children }: PageWrapperProps) {
  return (
    <motion.div
      // Estado inicial: La página empieza invisible y desplazada 20 píxeles hacia abajo
      initial={{ opacity: 0, y: 20 }}
      
      // Estado de ciclo activo: Transiciona a opacidad total y recupera su posición original
      animate={{ opacity: 1, y: 0 }}
      
      // Estado de salida: Al desmontar la página, se desvanece y sube 20 píxeles
      exit={{ opacity: 0, y: -20 }}
      
      // Configuración de tiempo y curva de aceleración física (Bezier cúbico elegante)
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  )
}