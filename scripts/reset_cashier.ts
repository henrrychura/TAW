// Importa el cliente de Prisma para interactuar con la base de datos
import { PrismaClient } from '@prisma/client'
// Importa la librería bcryptjs para encriptar contraseñas de forma segura
import bcrypt from 'bcryptjs'

// Instancia el cliente de Prisma para poder usarlo en el código
const prisma = new PrismaClient()

// Función asíncrona principal que ejecuta la lógica de actualización
async function main() {
  // Encripta la contraseña 'admin123' con un factor de costo de 10 (salting)
  const hashedPassword = await bcrypt.hash('admin123', 10)
  
  // Modifica el registro en la base de datos
  await prisma.user.update({
    // Busca al usuario que tenga el identificador de empleado 'cash001'
    where: { employeeId: 'cash001' },
    // Actualiza el campo 'password' con la nueva contraseña ya encriptada
    data: { password: hashedPassword }
  })
  
  // Muestra un mensaje en la consola confirmando que el proceso terminó con éxito
  console.log('Contraseña del cajero restablecida a admin123')
}

// Ejecuta la función principal definida anteriormente
main()