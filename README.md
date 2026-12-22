# CampusCloud — Polyglot Persistence Platform

![Node.js](https://img.shields.io/badge/Node.js-Express_5-339933?logo=node.js&logoColor=white)
![SQL Server](https://img.shields.io/badge/SQL_Server-ACID_Core-CC2927?logo=microsoftsqlserver&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Document_Catalog-47A248?logo=mongodb&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)
![CI](https://github.com/mariano-si7/CAMPUSCLOUD/actions/workflows/ci.yml/badge.svg)

**CampusCloud** es una plataforma backend contenerizada que implementa el paradigma de **Persistencia Políglota (*Polyglot Persistence*)**: una misma API REST en **Node.js / Express 5** orquesta múltiples motores de bases de datos, eligiendo el motor óptimo para cada tipo de carga de trabajo académica.

---

## Arquitectura del Sistema

```mermaid
flowchart LR
    Web["Portal Web + Reverse Proxy\n(Nginx :80)"] --> API["CampusCloud API\n(Node.js + Express 5 :3001)"]
    API -->|Transacciones ACID\nEstudiantes, Servicios, Solicitudes| SQL[("Microsoft SQL Server\n(:1433)")]
    API -->|Catálogo Flexible\nEsquema Documental| MONGO[("MongoDB\n(:27017)")]
    SQL -.->|Respaldo / Comparativa Relacional| PG[("PostgreSQL 16\n+ pgAdmin")]
    API -.->|Modelos NoSQL Complementarios| LABS["Cassandra (Eventos)\nNeo4j (Grafos)"]
```

### Decisiones de Persistencia Políglota

| Motor | Caso de uso en CampusCloud | Por qué se eligió |
| :--- | :--- | :--- |
| **Microsoft SQL Server** | `Estudiantes`, `Servicios`, `Solicitudes` | Integridad referencial estricta (`FK`), transacciones ACID, `JOIN`s consistentes y control granular de permisos por roles (`sql/05_usuarios_roles.sql`, `sql/06_usuario_api_sql.sql`). |
| **MongoDB** | `catalogo_servicios` | Esquema flexible para requisitos variables, metadatos y etiquetas por trámite universitario sin migraciones rígidas. |
| **PostgreSQL 16** | Réplica relacional y administración vía pgAdmin | Comparativa relacional open-source dentro de la misma red contenerizada. |
| **Cassandra / Neo4j** | Scripts de eventos de alta escritura y relaciones en grafo (`cassandra/`, `neo4j/`) | Modelado columnar para telemetría/eventos y consultas de grafos para afinidad y dependencias académicas. |

---

## Endpoints de la API Políglota

| Método | Ruta | Motor | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | — | Estado general de la API |
| `GET` | `/api/salud` | SQL Server + MongoDB | Healthcheck simultáneo de ambos motores |
| `GET / POST` | `/api/estudiantes` | SQL Server | Listar y crear estudiantes con validación y mapeo de errores SQL (`2627`, `2601`, `547` → HTTP `409`) |
| `GET / PUT / DELETE` | `/api/estudiantes/:id` | SQL Server | Consulta, actualización parcial y eliminación por ID |
| `GET / POST / PUT / DELETE` | `/api/servicios` | SQL Server | Gestión del catálogo relacional de servicios |
| `GET / POST / PUT / DELETE` | `/api/solicitudes` | SQL Server | Solicitudes transaccionales con `JOIN` y filtros por `estado`, `id_estudiante`, `id_servicio` |
| `GET / POST / PUT / DELETE` | `/api/catalogo-servicios` | MongoDB | Catálogo documental extendido con atributos dinámicos |

> Incluye colección lista para importar en Postman: [`CampusCloud_API.postman_collection.json`](./CampusCloud_API.postman_collection.json).

---

## Estructura del Repositorio

```text
CampusCloud/
├── api/                     # Backend Node.js + Express 5 (SQL Server + MongoDB)
│   ├── src/
│   │   ├── config/          # Conexiones y variables de entorno (sqlserver.js, mongodb.js)
│   │   ├── controllers/     # Lógica de negocio por dominio
│   │   ├── routes/          # Definición de endpoints REST
│   │   └── utils/           # Helpers SQL (soporte IDENTITY/manual + mapeo de errores)
│   ├── tests/               # Pruebas automatizadas (node --test)
│   └── Dockerfile
├── compose/                 # Orquestación Docker Compose + Nginx reverse proxy
├── sql/                     # DDL, datos semilla y usuarios con privilegio mínimo (SQL Server)
├── mongodb/                 # Scripts de colecciones, CRUD y pipelines de agregación
├── cassandra/               # Keyspace y consultas CQL
├── neo4j/                   # Nodos, relaciones y consultas Cypher
└── .github/workflows/ci.yml # Integración continua (API tests + Compose validation)
```

---

## Arranque Rápido

### 1. Configurar variables de entorno
```bash
cp compose/.env.example compose/.env
# Edita las contraseñas en compose/.env antes de levantar los servicios
```

### 2. Crear red y volúmenes externos (primera vez) y levantar contenedores
```bash
docker network create campuscloud-db-net
docker volume create campuscloud-postgres-data
docker volume create campuscloud-pgadmin-data
docker volume create campuscloud-sqlserver-data
docker volume create campuscloud-mongo-data

docker compose --env-file compose/.env -f compose/docker-compose.yml up -d --build
```

### 3. Ejecutar pruebas automatizadas de la API
```bash
cd api
npm ci
npm test
```

---

## Seguridad Aplicada
- Secretos desacoplados mediante archivos `.env` excluidos en `.gitignore` (solo `.env.example` con valores de ejemplo en el repositorio).
- Usuarios de aplicación con privilegios mínimos dedicados para SQL Server (`sql/06_usuario_api_sql.sql`) y MongoDB.
- Consultas parametrizadas (`request.input(...)`) para mitigar inyección SQL y validación estricta de enteros positivos (`parsePositiveInt`).

---

## Equipo

Proyecto académico desarrollado en equipo por **Mariano Calzadilla Alvarez** y **Raúl Cruz Morales** (UTTT).
