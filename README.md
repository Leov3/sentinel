# Sentinel

Reloj StandBy para monitor 4:3 con modos reloj, widgets y fotos/cámara.

## Despliegue con Docker

Requisitos: Docker Engine y Docker Compose.

```bash
cp .env.example .env
```

Edita `.env` y cambia `POSTGRES_PASSWORD`. Después inicia la aplicación:

```bash
docker compose up -d --build
```

Abre `http://IP_DEL_SERVIDOR:8080`.

La configuración se guarda en PostgreSQL mediante un volumen persistente llamado `sentinel_db`. Para actualizar:

```bash
git pull
docker compose up -d --build
```

Para ver logs:

```bash
docker compose logs -f
```

OAuth de Google Fotos queda pendiente. Immich requiere servidor, API key y álbum configurados desde la pantalla de ajustes.
