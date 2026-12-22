const express = require('express')
const catalogoServiciosRoutes = require('./routes/catalogo-servicios.routes')
const estudiantesRoutes = require('./routes/estudiantes.routes')
const serviciosRoutes = require('./routes/servicios.routes')
const solicitudesRoutes = require('./routes/solicitudes.routes')
const saludRoutes = require('./routes/salud.routes')
const { mapSqlError } = require('./utils/sql-helpers')

const app = express()

app.use(express.json())

app.get('/', (_req, res) => {
  res.json({ message: 'CampusCloud API en funcionamiento (MongoDB + SQL Server)' })
})

app.use('/api/catalogo-servicios', catalogoServiciosRoutes)
app.use('/api/estudiantes', estudiantesRoutes)
app.use('/api/servicios', serviciosRoutes)
app.use('/api/solicitudes', solicitudesRoutes)
app.use('/api/salud', saludRoutes)

app.use((error, _req, res, _next) => {
  if (error?.type === 'entity.parse.failed') {
    return res.status(400).json({ mensaje: 'JSON inválido en el cuerpo de la petición' })
  }

  const sqlMapped = mapSqlError(error)
  if (sqlMapped) {
    return res.status(sqlMapped.status).json({ mensaje: sqlMapped.mensaje })
  }

  if (error?.statusCode) {
    return res.status(error.statusCode).json({ mensaje: error.message })
  }

  console.error('Error en la API:', error)
  res.status(500).json({ mensaje: 'Error interno del servidor' })
})

module.exports = app
