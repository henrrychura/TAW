## Descripción

Sistema de Punto de Venta (POS) desarrollado con tecnologías modernas de desarrollo web. Permite la gestión de ventas, usuarios, autenticación, reportes y administración de personal mediante una interfaz moderna y amigable.

---

## Tecnologías Utilizadas

### Frontend

* React
* Vite
* TailwindCSS
* Radix UI
* Framer Motion
* Recharts

### Backend

* Node.js
* Express
* Prisma ORM
* Zod
* JWT (JSON Web Token)

### Base de Datos

* SQLite (desarrollo)
* PostgreSQL (producción)

---

## Credenciales de Acceso

Administrador:

Usuario:
admin

Contraseña:
admin123

---

## Ejecución del Proyecto

### 1. Ejecutar Backend

Abrir una terminal y ubicarse dentro de la carpeta:

```bash
cd server
```

Ejecutar:

```bash
node --loader ts-node/esm index.ts
```

El servidor backend iniciará correctamente.

---

### 2. Ejecutar Frontend

Abrir una segunda terminal en la raíz del proyecto.

Ejecutar:

```bash
npm run dev
```

Luego abrir el enlace generado por Vite en el navegador.

---

## Funcionalidades

* Gestión de ventas.
* Gestión de usuarios.
* Roles de acceso (Administrador y Cajero).
* Recuperación y cambio de contraseña.
* Reportes y analíticas.
* Historial de ventas.
* Gestión de personal.
* Interfaz moderna y responsiva.

---

## Estructura General

```text
src/        -> Frontend React
server/     -> Backend Express
prisma/     -> Base de datos y esquema Prisma
public/     -> Recursos públicos
```

---

## Autor

Henrry Chura
