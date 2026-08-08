# ¿Cómo conectar Contably a Google Cloud?

Actualmente, el frontend de la aplicación está funcionando de manera independiente (simulando una base de datos en el `localStorage` de tu navegador para que puedas probarla inmediatamente). 

Para que sea una aplicación Full-Stack real conectada a la nube de Google, necesitas implementar una arquitectura de 3 capas. Aquí tienes el paso a paso exacto:

## Arquitectura en Google Cloud
1. **Base de Datos:** Google Cloud SQL (MySQL).
2. **Backend (API):** Google Cloud Run (Ejecutando tu servidor Node.js/Express).
3. **Frontend:** Firebase Hosting o Google Cloud Storage (Sirviendo tu React SPA).

---

### PASO 1: Configurar la Base de Datos (Google Cloud SQL)
1. Ve a la consola de Google Cloud y busca **SQL**.
2. Crea una nueva instancia de **MySQL** (versión 8.0 recomendada).
3. Configura una contraseña para el usuario `root`.
4. En la sección de **Conexiones**, asegúrate de habilitar la IP Pública (y por seguridad, restringe qué IPs pueden conectarse, o usa el conector de Cloud Run).
5. Crea una base de datos llamada `contably_db`.
6. Conéctate a esta base de datos usando un cliente como DBeaver o MySQL Workbench y ejecuta todo el código que está en el archivo `database/schema.sql`.

### PASO 2: Configurar y Desplegar el Backend (Node.js)
Tu backend (la carpeta `backend/`) es el puente seguro entre tu frontend y tu base de datos.
1. Crea un archivo `.env` en la carpeta de tu backend con las credenciales de tu Cloud SQL:
   ```env
   DB_HOST=ip_de_tu_cloud_sql
   DB_USER=root
   DB_PASSWORD=tu_contraseña_segura
   DB_NAME=contably_db
   JWT_SECRET=una_clave_secreta_muy_larga_y_segura
   PORT=8080
   ```
2. El archivo `backend/db.ts` ya está configurado para leer estas variables y crear un "Pool de Conexiones" (la forma más eficiente de conectarse a Cloud SQL).
3. **Despliegue:** Empaqueta tu backend en un contenedor Docker y súbelo a **Google Cloud Run**. Cloud Run te dará una URL pública, por ejemplo: `https://contably-api-xyz.a.run.app`.

### PASO 3: Conectar el Frontend a la Nube
Una vez que tu backend está en Cloud Run, debes decirle a tu frontend (React) que deje de usar el `localStorage` y empiece a hacer peticiones HTTP reales a esa URL.

Para hacer esto, debes modificar el archivo `services/api.ts` (he actualizado este archivo en este parche para que veas cómo queda el código real).

En tu `context/AppContext.tsx`, en lugar de hacer `localStorage.setItem`, llamarías a las funciones de `api.ts`:
```typescript
// Ejemplo de cómo se vería el login real en AppContext.tsx
const login = async (email: string, pass: string) => {
  try {
    const data = await api.login(email, pass);
    // data.token contiene el JWT real generado por tu backend
    localStorage.setItem('contably_active_session', JSON.stringify(data.user));
    setState(prev => ({ ...prev, user: data.user }));
  } catch (error) {
    throw new Error('Credenciales inválidas');
  }
};
```

### Resumen del Flujo de Datos Real
1. El usuario hace clic en "Ingresar" en React.
2. React ejecuta `api.login(email, password)` que hace un `fetch` POST a `https://tu-cloud-run.app/api/auth/login`.
3. Cloud Run recibe la petición, se conecta a Cloud SQL, verifica el hash de la contraseña con `bcrypt`.
4. Si es correcto, Cloud Run genera un Token JWT y lo devuelve a React.
5. React guarda ese Token y lo envía en los *Headers* (`Authorization: Bearer <token>`) en cada petición futura (ej. al crear un movimiento).
