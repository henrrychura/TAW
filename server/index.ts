import express from 'express';
import cors from 'cors';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

// Clave secreta para firmar los tokens JWT (obtenida del entorno o usa una por defecto)
const JWT_SECRET = process.env.JWT_SECRET || 'fallback_super_secret_key_123';

const prisma = new PrismaClient();
const app = express();

// Middlewares globales
app.use(cors()); // Permite peticiones desde otros servidores o puertos (CORS)
app.use(express.json()); // Permite al servidor entender formatos JSON en el cuerpo de las peticiones

// ==========================================
// ESQUEMAS DE VALIDACIÓN DE DATOS (ZOD)
// ==========================================

// Validación para la creación/edición de productos
const productSchema = z.object({
  name: z.string().min(1),
  sku: z.string().min(1),
  barcode: z.string().min(1),
  category: z.string().min(1),
  size: z.string().optional().nullable(),
  color: z.string().optional().nullable(),
  costPrice: z.number().positive(),
  sellingPrice: z.number().positive(),
  gst: z.number().min(0),
  stock: z.number().int().min(0),
  supplier: z.string().optional().nullable(),
});

// Validación para la creación/edición de usuarios del sistema
const userSchema = z.object({
  employeeId: z.string().min(1),
  name: z.string().min(1),
  role: z.enum(['ADMIN', 'CASHIER']),
  phone: z.string().optional().nullable(),
  password: z.string().min(6),
  isActive: z.boolean().optional(),
});

// Validación para las credenciales de inicio de sesión
const loginSchema = z.object({
  employeeId: z.string().min(1),
  password: z.string().min(1),
});

// Validación para los ajustes generales de la tienda
const settingsSchema = z.object({
  name: z.string().min(1),
  address: z.string().min(1),
  gstin: z.string().min(1),
  upiId: z.string().min(1),
  phone: z.string().min(1),
  cashierPassword: z.string().optional().nullable(),
});

// ==========================================
// API DE AUTENTICACIÓN Y USUARIOS
// ==========================================

// Inicio de sesión (Login)
app.post('/api/auth/login', async (req, res) => {
  try {
    const { employeeId, password } = loginSchema.parse(req.body);
    
    // 1. Intenta validar con la contraseña individual del usuario
    let user = await prisma.user.findFirst({
      where: { employeeId, isActive: true }
    });

    let isValid = false;
    if (user && await bcrypt.compare(password, user.password)) {
      isValid = true;
    }

    // 2. Si falla y es un cajero, intenta validar con la contraseña global de cajeros de la tienda
    if (!isValid && (!user || user.role === 'CASHIER')) {
      const settings = await prisma.storeSettings.findFirst();
      if (settings?.cashierPassword && await bcrypt.compare(password, settings.cashierPassword)) {
        user = user || await prisma.user.findFirst({
          where: { employeeId, isActive: true, role: 'CASHIER' }
        });
        if (user) isValid = true;
      }
    }

    // Si no es válido o no existe, devuelve error de autenticación
    if (!user || !isValid) {
      return res.status(401).json({ error: 'Credenciales inválidas o cuenta desactivada' });
    }

    // Genera el token de seguridad JWT válido por 12 horas
    const token = jwt.sign(
      { id: user.id, employeeId: user.employeeId, role: user.role },
      JWT_SECRET,
      { expiresIn: '12h' }
    );

    // Excluye la contraseña de la respuesta enviada al cliente
    const { password: _, ...safeUser } = user;
    res.json({ user: safeUser, token });
  } catch (error) {
    res.status(400).json({ error: 'Error al iniciar sesión' });
  }
});

// Cambiar contraseña de forma voluntaria
app.post('/api/auth/change-password', async (req, res) => {
  try {
    const { employeeId, currentPassword, newPassword } = z.object({
      employeeId: z.string(),
      currentPassword: z.string(),
      newPassword: userSchema.shape.password
    }).parse(req.body);

    const user = await prisma.user.findFirst({
      where: { employeeId }
    });

    if (!user || !(await bcrypt.compare(currentPassword, user.password))) {
      return res.status(401).json({ error: 'La verificación de la contraseña actual falló' });
    }

    // Encripta la nueva contraseña
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await prisma.user.update({
      where: { id: user.id },
      data: { password: hashedPassword }
    });

    res.json({ message: 'Contraseña cambiada exitosamente' });
  } catch (error) {
    res.status(400).json({ error: 'No se pudo cambiar la contraseña' });
  }
});

// ==========================================
// MIDDLEWARES DE PROTECCIÓN DE RUTAS
// ==========================================

// Requiere obligatoriamente rol de Administrador (ADMIN)
const requireAdmin = async (req: any, res: any, next: any) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No autorizado: Falta el token de acceso' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    const user = await prisma.user.findUnique({ where: { id: decoded.id } });
    if (!user || user.role !== 'ADMIN' || !user.isActive) {
      return res.status(403).json({ error: 'Prohibido: Se requiere acceso de administrador' });
    }
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'No autorizado: Token inválido o vencido' });
  }
};

// Requiere ser Administrador u obtener autorización temporal mediante clave maestra de administrador
const requireAdminOrKey = async (req: any, res: any, next: any) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No autorizado: Falta el token de acceso' });
  }

  const token = authHeader.split(' ')[1];
  const adminKey = req.headers['x-admin-verification-key'];

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    const user = await prisma.user.findUnique({ where: { id: decoded.id } });
    
    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'No autorizado' });
    }

    // Si es administrador pasa directamente
    if (user.role === 'ADMIN') {
      req.user = user;
      return next();
    }

    // Si es cajero, se verifica si proporcionó la clave maestra de algún administrador activo
    if (adminKey) {
      const admin = await prisma.user.findFirst({ where: { role: 'ADMIN', isActive: true } });
      if (admin && await bcrypt.compare(adminKey, admin.password)) {
        req.user = user;
        return next();
      }
    }

    return res.status(403).json({ error: 'Prohibido: Se requiere verificación de administrador' });
  } catch (err) {
    return res.status(401).json({ error: 'No autorizado: Token inválido' });
  }
};

// ==========================================
// CRUD DE USUARIOS (SOLO ADMINISTRADORES)
// ==========================================

// Obtener lista completa de usuarios
app.get('/api/users', requireAdmin, async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' }
    });
    // Oculta las contraseñas encriptadas antes de responder por privacidad
    res.json(users.map(({ password, ...u }) => u));
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener los usuarios' });
  }
});

// Crear un nuevo usuario
app.post('/api/users', requireAdmin, async (req: any, res) => {
  try {
    const validatedData = userSchema.parse(req.body);
    validatedData.password = await bcrypt.hash(validatedData.password, 10);

    const user = await prisma.user.create({
      data: {
        ...validatedData,
        id: crypto.randomUUID(),
        updatedAt: new Date()
      }
    });

    const { password, ...safeUser } = user;
    res.status(201).json(safeUser);
  } catch (error) {
    res.status(400).json({ error: 'Error al crear el usuario' });
  }
});

// Modificar un usuario existente
app.put('/api/users/:id', requireAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    const validatedData = userSchema.partial().parse(req.body);
    // Si se envía una nueva contraseña y no viene ya hasheada, se encripta
    if (validatedData.password && !validatedData.password.startsWith('$2a$')) {
      validatedData.password = await bcrypt.hash(validatedData.password, 10);
    }
    const user = await prisma.user.update({
      where: { id },
      data: validatedData
    });
    const { password, ...safeUser } = user;
    res.json(safeUser);
  } catch (error) {
    res.status(500).json({ error: 'Error al actualizar el usuario' });
  }
});

// Almacenamiento temporal en memoria de tokens de restablecimiento de contraseña
const resetTokens = new Map<string, { expiresAt: number }>();

// Generar un token temporal para restablecer contraseña (Vence en 15 minutos)
app.post('/api/users/:id/reset-token', requireAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    const token = crypto.randomUUID();
    resetTokens.set(`${id}-${token}`, { expiresAt: Date.now() + 15 * 60 * 1000 });
    res.json({ token });
  } catch (error) {
    res.status(400).json({ error: 'Error al generar el token' });
  }
});

// Aplicar el cambio de contraseña usando el token temporal generado
app.post('/api/users/:id/reset-password', async (req, res) => {
  const { id } = req.params;
  try {
    const { token, newPassword } = z.object({
      token: z.string(),
      newPassword: z.string().min(6)
    }).parse(req.body);

    const tokenKey = `${id}-${token}`;
    const tokenData = resetTokens.get(tokenKey);

    if (!tokenData || tokenData.expiresAt < Date.now()) {
      return res.status(401).json({ error: 'Token inválido o expirado' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id },
      data: { password: hashedPassword }
    });

    resetTokens.delete(tokenKey); // Borra el token utilizado para evitar reuso
    res.json({ message: 'Contraseña restablecida exitosamente' });
  } catch (error) {
    res.status(400).json({ error: 'Error al restablecer la contraseña' });
  }
});

// Función auto-ejecutable para crear un usuario administrador base si el sistema está vacío
const initializeAdmin = async () => {
  const admin = await prisma.user.findUnique({ where: { employeeId: 'admin' } });
  if (!admin) {
    const hashedPassword = await bcrypt.hash('admin123', 10);
    await prisma.user.create({
      data: {
        id: crypto.randomUUID(),
        employeeId: 'admin',
        name: 'System Admin',
        role: 'ADMIN',
        password: hashedPassword,
        isActive: true,
        updatedAt: new Date()
      }
    });
    console.log('Administrador por defecto creado: admin / admin123');
  }
};
initializeAdmin();

// ==========================================
// API DE GESTIÓN DE PRODUCTOS (INVENTARIO)
// ==========================================

// Obtener lista de productos con paginación y buscador integrado
app.get('/api/products', async (req, res) => {
  try {
    const { page = '1', limit = '50', search = '' } = req.query;
    const p = parseInt(String(page));
    const l = parseInt(String(limit));
    const skip = (p - 1) * l;

    const where: any = {};
    if (search) {
      where.OR = [
        { name: { contains: String(search) } },
        { sku: { contains: String(search) } },
        { barcode: { contains: String(search) } },
      ];
    }

    const total = await prisma.product.count({ where });
    const products = await prisma.product.findMany({
      where,
      skip,
      take: l,
      orderBy: { createdAt: 'desc' },
    });

    res.json({
      products,
      total,
      page: p,
      limit: l,
      hasMore: skip + products.length < total
    });
  } catch (error) {
    console.error('Error al recuperar productos:', error);
    res.status(500).json({ error: 'Error al obtener los productos' });
  }
});

// Crear un producto nuevo
app.post('/api/products', requireAdminOrKey, async (req, res) => {
  try {
    const validatedData = productSchema.parse(req.body);
    const product = await prisma.product.create({
      data: {
        ...validatedData as any,
        id: crypto.randomUUID()
      },
    });

    res.status(201).json(product);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues });
    } else {
      res.status(500).json({ error: 'Error al crear el producto' });
    }
  }
});

// Actualizar información de un producto
app.put('/api/products/:id', requireAdminOrKey, async (req, res) => {
  const { id } = req.params;
  try {
    const validatedData = productSchema.partial().parse(req.body);
    const product = await prisma.product.update({
      where: { id },
      data: validatedData as any,
    });
    res.json(product);
  } catch (error) {
    res.status(500).json({ error: 'Error al actualizar el producto' });
  }
});

// Eliminar un producto
app.delete('/api/products/:id', requireAdminOrKey, async (req, res) => {
  const { id } = req.params;
  try {
    await prisma.product.delete({ where: { id } });
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: 'Error al eliminar el producto' });
  }
});

// Alertas de Stock Bajo (Muestra productos con 10 o menos unidades disponibles)
app.get('/api/inventory/low-stock', async (req, res) => {
  try {
    const products = await prisma.product.findMany({
      where: {
        stock: { lte: 10 }
      },
      orderBy: { stock: 'asc' },
      take: 10 // Limita a las 10 alertas más urgentes
    });
    res.json(products);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener los productos con stock bajo' });
  }
});

// ==========================================
// API DE COMPRAS Y VENTAS (ÓRDENES)
// ==========================================

// Validación estructural para registrar un pedido
const orderSchema = z.object({
  totalAmount: z.number().positive(),
  gstAmount: z.number().min(0),
  paymentMethod: z.string().min(1),
  customerName: z.string().optional().nullable(),
  customerMobile: z.string().optional().nullable(),
  userId: z.string().optional().nullable(),
  items: z.array(z.object({
    productId: z.string().min(1),
    quantity: z.number().int().positive(),
    price: z.number().positive(),
  })),
});

// Registrar nueva orden y actualizar existencias automáticamente en transacción segura
app.post('/api/orders', async (req, res) => {
  try {
    const validatedData = orderSchema.parse(req.body);
    const { totalAmount, gstAmount, paymentMethod, customerName, customerMobile, items, userId } = validatedData;

    // Transacción aislada: Si una operación intermedia falla, todo vuelve a su estado original (Rollback)
    const result = await prisma.$transaction(async (tx) => {
      // 1. Genera número correlativo automático para la factura (Ej: INV-0005)
      const orderCount = await tx.order.count();
      const invoiceNo = `INV-${(orderCount + 1).toString().padStart(4, '0')}`;

      // 2. Registra la cabecera del pedido
      const order = await tx.order.create({
        data: {
          id: crypto.randomUUID(),
          invoiceNo,
          totalAmount,
          gstAmount,
          paymentMethod,
          customerName,
          customerMobile,
          userId,
        },
        include: {
          items: {
            include: {
              product: true
            }
          }
        }
      });

      // 3. Valida disponibilidad de inventario y descuenta existencias para cada artículo comprado
      for (const item of items) {
        const product = await tx.product.findUnique({
          where: { id: item.productId },
        });

        if (!product) {
          throw new Error(`Producto ${item.productId} no encontrado`);
        }

        if (product.stock < item.quantity) {
          throw new Error(`Stock insuficiente para ${product.name}`);
        }

        // Inserta la relación del artículo con su respectivo pedido
        await tx.orderItem.create({
          data: {
            id: crypto.randomUUID(),
            orderId: order.id,
            productId: item.productId,
            quantity: item.quantity,
            price: item.price,
          },
        });

        // Descuenta el stock correspondiente del inventario global
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stock: {
              decrement: item.quantity,
            },
          },
        });
      }

      // 4. Retorna los detalles finales del pedido y sus relaciones actualizadas
      return await tx.order.findUnique({
        where: { id: order.id },
        include: {
          items: {
            include: {
              product: true
            }
          }
        }
      });
    });

    res.status(201).json(result);
  } catch (error: any) {
    console.error('Error al procesar la orden:', error);
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues });
    } else {
      res.status(500).json({ error: error.message || 'Error interno al procesar el pedido' });
    }
  }
});

// Obtener todas las órdenes con filtros avanzados de búsqueda y paginación
app.get('/api/orders', async (req, res) => {
  try {
    const { search, startDate, endDate, methods, page = '1', limit = '50' } = req.query;
    
    const p = parseInt(String(page));
    const l = parseInt(String(limit));
    const skip = (p - 1) * l;

    const where: any = {};

    // 1. Filtrado de texto global (factura, nombre o teléfono)
    if (search) {
      where.OR = [
        { invoiceNo: { contains: String(search) } },
        { customerMobile: { contains: String(search) } },
        { customerName: { contains: String(search) } },
      ];
    }

    // 2. Filtrado por rango cronológico de fechas
    if (startDate || endDate) {
      where.date = {};
      if (startDate) {
        where.date.gte = new Date(String(startDate));
      }
      if (endDate) {
        const end = new Date(String(endDate));
        end.setHours(23, 59, 59, 999); // Incluye el último día completo
        where.date.lte = end;
      }
    }

    // 3. Filtrado por métodos de pago seleccionados
    if (methods) {
      const methodsArray = Array.isArray(methods) ? (methods as string[]) : [String(methods)];
      const cleanMethods = methodsArray.filter(m => m && m.trim() !== '');
      if (cleanMethods.length > 0) {
        where.paymentMethod = { in: cleanMethods };
      }
    }

    const totalCount = await prisma.order.count({ where });

    const orders = await prisma.order.findMany({
      where,
      skip,
      take: l,
      orderBy: { date: 'desc' },
      include: {
        processedBy: {
          select: { name: true, employeeId: true, isActive: true }
        },
        _count: {
          select: { items: true }
        }
      }
    });

    res.json({
      orders,
      total: totalCount,
      page: p,
      limit: l,
      hasMore: skip + orders.length < totalCount
    });
  } catch (error) {
    console.error('Error en el servicio de paginación de órdenes:', error);
    res.status(500).json({ error: 'Error al recuperar el listado fragmentado de órdenes' });
  }
});

// Obtener los detalles completos de una única orden por su ID
app.get('/api/orders/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        processedBy: {
          select: { name: true, employeeId: true, isActive: true }
        },
        items: {
          include: {
            product: true
          }
        }
      }
    });

    if (!order) return res.status(404).json({ error: 'Orden no encontrada' });
    res.json(order);
  } catch (error) {
    res.status(500).json({ error: 'Error al recuperar los detalles de la orden' });
  }
});

// ==========================================
// API DE CONFIGURACIÓN DEL SISTEMA
// ==========================================

// Consultar los parámetros e información de la tienda corporativa
app.get('/api/settings', async (req, res) => {
  try {
    let settings = await prisma.storeSettings.findFirst();
    if (!settings) {
      // Inicializa datos por defecto si la base de datos se encuentra en blanco
      settings = await prisma.storeSettings.create({
        data: {
          id: '1',
          name: 'LOOMPOS',
          address: '123 Trend Avenue, Mumbai',
          gstin: '27AAAAA0000A1Z5',
          upiId: 'store@upi',
          phone: '+91 98765 43210',
        }
      });
    }
    res.json(settings);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener la configuración' });
  }
});

// Actualizar los parámetros empresariales de la tienda
app.put('/api/settings', async (req, res) => {
  try {
    const validatedData = settingsSchema.parse(req.body);
    if (validatedData.cashierPassword && !validatedData.cashierPassword.startsWith('$2a$')) {
      validatedData.cashierPassword = await bcrypt.hash(validatedData.cashierPassword, 10);
    }
    const settings = await prisma.storeSettings.findFirst();
    
    let updated;
    if (settings) {
      updated = await prisma.storeSettings.update({
        where: { id: settings.id },
        data: validatedData,
      });
    } else {
      updated = await prisma.storeSettings.create({
        data: { 
          ...validatedData, 
          id: '1',
          updatedAt: new Date()
        },
      });
    }
    res.json(updated);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues });
    } else {
      res.status(500).json({ error: 'Error al actualizar los ajustes corporativos' });
    }
  }
});

// ==========================================
// API DE MÉTRICAS Y REPORTES (ANALYTICS)
// ==========================================

// Resumen estadístico consolidado del día actual
app.get('/api/analytics/summary', async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Fija la hora a las 00:00:00 del día actual

    // Sumariza ingresos totales, montos recaudados de impuestos e historial de pedidos concretados hoy
    const stats = await prisma.order.aggregate({
      where: { date: { gte: today } },
      _sum: { totalAmount: true, gstAmount: true },
      _count: { id: true }
    });

    // Agrupa e identifica las recaudaciones financieras ordenadas por modalidad de pago
    const paymentModes = await prisma.order.groupBy({
      by: ['paymentMethod'],
      where: { date: { gte: today } },
      _sum: { totalAmount: true }
    });

    res.json({
      revenue: stats._sum.totalAmount || 0,
      gst: stats._sum.gstAmount || 0,
      orders: stats._count.id || 0,
      paymentBreakdown: paymentModes
    });
  } catch (error) {
    res.status(500).json({ error: 'Error al recuperar el balance de operaciones diario' });
  }
});

// Métricas comparativas de rendimiento financiero de los últimos 7 días
app.get('/api/analytics/sales', async (req, res) => {
  try {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const orders = await prisma.order.findMany({
      where: { date: { gte: sevenDaysAgo } },
      select: { date: true, totalAmount: true },
      orderBy: { date: 'asc' }
    });

    // Clasifica y agrupa los ingresos segmentados por fecha calendario (YYYY-MM-DD)
    const dailyData: Record<string, number> = {};
    orders.forEach(o => {
      const dateStr = o.date.toISOString().split('T')[0];
      dailyData[dateStr] = (dailyData[dateStr] || 0) + o.totalAmount;
    });

    const result = Object.entries(dailyData).map(([date, amount]) => ({
      date,
      amount
    })).sort((a, b) => a.date.localeCompare(b.date));

    res.json(result);
  } catch (error) {
    res.status(500).json({ error: 'Error al recuperar los históricos de venta semanales' });
  }
});

// ==========================================
// APERTURA Y ESCUCHA DEL SERVIDOR
// ==========================================
const PORT = 3001;
app.listen(PORT, () => {
  console.log(`Servidor activo y corriendo en http://localhost:${PORT}`);
});