# Manual de Instalación y Despliegue (Adine App)

Este documento describe los pasos y consideraciones necesarias para desplegar la aplicación "Adine App" (Frontend React/Vite + Backend Node.js) en un servidor Linux de producción, así como la configuración de las múltiples conexiones a bases de datos (SAP HANA, MariaDB/MySQL).

---

## 1. Requisitos Previos del Servidor Linux

El servidor Linux (Ubuntu, Debian, CentOS, etc.) debe tener instalados los siguientes componentes:

- **Node.js** (versión 18.x o superior): Entorno de ejecución para el servidor backend.
- **NPM** (viene con Node.js): Gestor de paquetes.
- **PM2**: Administrador de procesos en producción para Node.js (permite que la aplicación corra en segundo plano y se reinicie sola si falla o si el servidor se reinicia).
  - Instalación: `sudo npm install -g pm2`
- **Nginx** (Recomendado): Servidor web que actuará como proxy inverso para el frontend estático y el backend API.

### Para el Servicio de Inteligencia Artificial (Chat Alex)
Si el servicio de Python también se hospedará en este servidor:
- **Python 3.9+**
- Entorno virtual activado y librerías instaladas (`pip install -r requirements.txt`).

---

## 2. Orígenes de Datos (Conexiones)

El sistema Adine App consolida información de múltiples orígenes. Asegúrate de tener las credenciales y puertos abiertos (firewall) para:

1. **Base de Datos Principal (MySQL/MariaDB)**: Almacena usuarios, permisos, nómina, préstamos, repositorios, etc.
2. **Base de Datos de Reportes (MariaDB - Espejo SAP)**: Una base de datos separada (normalmente un backup sincronizado) desde donde se consumen las vistas de ventas y compras (ej. `vw_sales_top_clients_90`).
3. **Servidor SAP HANA**: Conexión directa (sólo lectura) para consultas en tiempo real sobre inventarios, frecuencia de piezas y auditoría.
4. **Servicio Python (IA Alex)**: Un microservicio local o externo que responde en el puerto `18000`.

---

## 3. Configuración del Entorno (`.env`)

En la raíz del proyecto, debes crear o editar el archivo `.env`. Copia el archivo `.env.example` (o usa el que viene en el código) y rellena los valores. Ningún dato de producción debe subirse al control de versiones.

```env
# 1. BASE DE DATOS PRINCIPAL (MySQL/MariaDB)
DB_HOST=ip_del_servidor_mysql
DB_PORT=3306
DB_USER=usuario_adine
DB_PASSWORD=password_seguro
DB_NAME=adine_app

# 2. SERVIDOR SAP HANA (Módulo Gerencia)
# El driver @sap/hana-client se conectará usando estas credenciales
HANA_HOST=ip_servidor_hana
HANA_PORT=30015
HANA_USER=usuario_sap_lectura
HANA_PASSWORD=password_sap
HANA_DATABASE=NDB
HANA_ENCRYPT=false

# 3. BASE DE DATOS ESPEJO SAP PARA REPORTES (MariaDB)
RPT_DB_HOST=ip_servidor_reportes
RPT_DB_PORT=3306
RPT_DB_USER=usuario_reportes
RPT_DB_PASSWORD=password_reportes
RPT_DB_NAME=reportes_sap

# 4. SERVICIO DE INTELIGENCIA ARTIFICIAL "ALEX"
# URL donde está corriendo el script de Python (sqlgen.py o similar)
ALEX_API_URL=http://127.0.0.1:18000/ask
```

> **Aviso de seguridad:** Otorgar **únicamente permisos de lectura (SELECT)** a los usuarios configurados en `HANA_USER` y `RPT_DB_USER`, ya que la aplicación no debe insertar ni modificar datos en SAP.

---

## 4. Proceso de Instalación

Sigue estos pasos dentro del servidor Linux:

### A. Clonar/Copiar el Proyecto
```bash
# Navegar al directorio donde vivirá la app, ej:
cd /var/www/
# Clonar repositorio o extraer .zip
git clone https://gitlab.com/tu-repo/adine-app.git
cd adine-app
```

### B. Instalar Dependencias
```bash
# Instala todas las librerías de Node
npm install
```
*(Nota: El paquete `@sap/hana-client` está importado dinámicamente. Si hay errores instalándolo en Linux nativo, validar la documentación de SAP sobre librerías de C++ requeridas, o instálalo manualmente con `npm install @sap/hana-client`).*

### C. Construir el Frontend (React/Vite)
El frontend debe compilarse a archivos estáticos (HTML/CSS/JS puros) para que Nginx o el mismo Node los sirva de forma eficiente.
```bash
npm run build
```
Esto generará una carpeta llamada `dist/` en la raíz del proyecto.

---

## 5. Despliegue en Producción

### Levantar el Backend Pasan a Producción (PM2)
El backend es el archivo `server.js`.
```bash
# Levantar el servidor usando PM2
pm2 start server.js --name "adine-backend"

# Guardar la lista de procesos para que arranquen al reiniciar el servidor
pm2 save
pm2 startup
```

El backend ahora estará corriendo en `http://localhost:3001` (u otro puerto configurado).

### Servir el Frontend (Opción Nginx - Recomendada)
Configura Nginx para servir la carpeta `dist/` cuando entren al dominio, y para redirigir las peticiones `/api` al backend.

Crea o edita `/etc/nginx/sites-available/adine`:
```nginx
server {
    listen 80;
    server_name sistema.tuempresa.com; # Tu dominio o IP

    # Servir archivos estáticos del frontend React
    location / {
        root /var/www/adine-app/dist;
        index index.html index.htm;
        try_files $uri $uri/ /index.html; # Fundamental para React Router
    }

    # Redirigir peticiones de la API al backend Node (PM2)
    location /api/ {
        proxy_pass http://127.0.0.1:3001/api/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Habilitar el sitio y reiniciar Nginx:
```bash
sudo ln -s /etc/nginx/sites-available/adine /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

---

## 6. Consideraciones Especiales del Sistema

1. **Timeout del Chat IA**: El módulo *Chat Alex* espera hasta 60 segundos antes de marcar un *Timeout*. Asegurarse de que el Nginx y la configuración de red permitan conexiones HTTP prolongadas.
2. **Carpetas de Subida (`/uploads` y `/documentos`)**: Asegurarse de que el usuario que ejecuta PM2 tenga permisos de escritura sobre la carpeta base de proyecto para que el sistema de Repositorio de Documentos, Vacaciones (archivos adjuntos) y Catálogos funcione.
   ```bash
   sudo chown -R $USER:$USER /var/www/adine-app
   ```
3. **Módulo de Vacaciones**: El sistema requiere que la tabla `users` contenga datos correctos de "fecha de ingreso" para el cálculo LFT de antigüedad.
4. **Respaldo de la BD**: Configurar en Cron un `mysqldump` diario para la base de datos principal (`adine_app`). Las bases de HANA y Reportes son solo espejo/lectura y no dependen de este sistema para su backup.
