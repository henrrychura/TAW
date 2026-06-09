// Importa el cliente de Prisma para conectarse y comunicarse con la base de datos
import { PrismaClient } from '@prisma/client'

// Inicializa una nueva instancia del cliente de Prisma
const prisma = new PrismaClient()

// Función asíncrona principal para ejecutar la consulta
async function main() {
  // Busca y obtiene todos los registros guardados en la tabla 'user' (usuarios)
  const users = await prisma.user.findMany()
  
  // Imprime en la consola la lista de usuarios recuperada de la base de datos
  console.log('Usuarios encontrados:', users)
}

// Llama a la función principal para ejecutar el proceso
main()