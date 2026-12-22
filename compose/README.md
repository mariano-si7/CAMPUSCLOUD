# Portal web y proxy inverso

El servicio `campuscloud-web` usa Nginx para servir la página estática de
`frontend/` y reenviar las rutas `/api/*` al contenedor `api-cloud`.

La API deja de publicar el puerto `3001` en el equipo anfitrión: queda
disponible únicamente dentro de la red Docker y mediante `http://campuscloud/api`.

## Abrir `http://campuscloud`

1. En el archivo `compose/.env`, configure `CAMPUSCLOUD_HTTP_PORT=80`.
2. Abra PowerShell **como administrador** y ejecute una sola vez:

   ```powershell
   Add-Content -Path "$env:windir\System32\drivers\etc\hosts" -Value "`n127.0.0.1 campuscloud"
   ```

3. Desde esta carpeta, reconstruya e inicie los servicios:

   ```powershell
   docker compose up -d --build
   ```

Después abra [http://campuscloud](http://campuscloud). Si el puerto 80 está ocupado,
asigne otro valor a `CAMPUSCLOUD_HTTP_PORT`; en ese caso será necesario incluirlo en
la URL.
