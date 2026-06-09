import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useStore } from '@/store/useStore'

// Definición de las propiedades que recibe el componente Guardián
interface AuthGuardProps {
  children: React.ReactNode // Componentes hijos que se intentan renderizar (las rutas protegidas)
  requiredRole?: 'ADMIN' | 'CASHIER' // Rol opcional requerido para acceder a la ruta
}

export default function AuthGuard({ children, requiredRole }: AuthGuardProps) {
  const { user, token } = useStore() // Obtiene el usuario y el token desde el estado global de la aplicación
  const location = useLocation() // Obtiene la ubicación/ruta actual en la que se encuentra el usuario

  // 1. Verificación de Autenticación: Si no hay usuario o no hay token, no está logueado
  if (!user || !token) {
    // Redirige al inicio de sesión pero guarda la URL a la que intentaba ingresar para volver ahí después
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  // 2. Verificación de Autorización: Si se requiere un rol específico, el usuario no lo tiene y tampoco es administrador
  if (requiredRole && user.role !== requiredRole && user.role !== 'ADMIN') {
    // Si el usuario no tiene el rol requerido y no es administrador, se le redirige a la sección de facturación
    return <Navigate to="/billing" replace />
  }

  // 3. Acceso permitido: Si pasa todas las validaciones, renderiza los componentes hijos normalmente
  return <>{children}</>
}