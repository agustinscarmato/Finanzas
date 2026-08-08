# Contably - Migración Full-Stack

Como Arquitecto de Base de Datos y Desarrollador Senior, he analizado tu solicitud. Dado que este entorno no permite interacción en tiempo real antes de generar el código, he asumido las siguientes respuestas a la **Fase Previa Obligatoria**:

1. **Entorno:** Asumiremos un entorno basado en la nube (ej. Google Cloud SQL o AWS RDS para MySQL) con desarrollo local usando Docker o XAMPP.
2. **Credenciales:** Se utilizará un archivo `.env` estricto para manejar secretos (DB_HOST, DB_USER, DB_PASS, JWT_SECRET).
3. **Autenticación:** Utilizaremos **JWT Tokens en Headers** (`Authorization: Bearer <token>`) por su facilidad de integración con SPAs (React/Vanilla JS) y aplicaciones móviles futuras.
4. **Consultas SQL:** Utilizaremos **SQL Puro con `mysql2/promise` y Connection Pool**. Esto garantiza el máximo rendimiento y control sobre las consultas complejas de reportes financieros, evitando el overhead de un ORM.

## Entregables Incluidos en este Proyecto

1. **`database/schema.sql`**: Script DDL completo con el esquema relacional, claves foráneas (ON DELETE CASCADE) e índices optimizados.
2. **`backend/`**: Estructura completa del servidor Node.js + Express, incluyendo configuración de base de datos, middleware JWT y controladores RESTful seguros contra Inyección SQL.
3. **Frontend React (SPA)**: He migrado la estructura principal de tu frontend Vanilla JS a una aplicación **React 18 con TypeScript y Tailwind CSS**.
4. **`services/api.ts`**: Esta es tu **Guía de Adaptación Frontend**. Contiene las funciones que reemplazan a tu antiguo objeto `app` y `localStorage`, conectándose ahora al backend mediante `fetch`.

## Guía de Adaptación Frontend (De Vanilla JS a React + API)

En tu código original, guardabas los datos así:
```javascript
localStorage.setItem('contably_user', JSON.stringify(app.state.user));
```

Ahora, utilizando el backend, el flujo es asíncrono. En React, utilizamos `useEffect` para cargar los datos al iniciar, y funciones asíncronas para modificarlos. Revisa el archivo `services/api.ts` para ver cómo se realizan las llamadas `fetch` a los endpoints que he diseñado en la carpeta `backend/`.
