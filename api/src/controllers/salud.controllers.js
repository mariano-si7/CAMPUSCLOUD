const env = require('../config/env')
const { getDb, isMongoConnected } = require('../config/mongodb')
const { getSqlPool, isSqlConnected } = require('../config/sqlserver')

const obtenerSalud = async (_req, res) => {
  const sqlStatus = { conectado: false, baseDatos: env.sql.database, usuario: env.sql.user }
  const mongoStatus = { conectado: false, baseDatos: env.mongo.database, usuario: env.mongo.user }

  if (isSqlConnected()) {
    try {
      await getSqlPool().request().query('SELECT 1 AS ok')
      sqlStatus.conectado = true
    } catch (error) {
      sqlStatus.error = error.message
    }
  }

  if (isMongoConnected()) {
    try {
      await getDb().command({ ping: 1 })
      mongoStatus.conectado = true
    } catch (error) {
      mongoStatus.error = error.message
    }
  }

  const todasConectadas = sqlStatus.conectado && mongoStatus.conectado
  const algunaConectada = sqlStatus.conectado || mongoStatus.conectado

  res.status(algunaConectada ? 200 : 503).json({
    estado: todasConectadas ? 'ok' : algunaConectada ? 'degradado' : 'error',
    aplicacion: 'CampusCloud API',
    mensaje: todasConectadas
      ? 'El servidor y todas las bases de datos están funcionando'
      : 'El servidor está funcionando con disponibilidad parcial de bases de datos',
    basesDatos: {
      sqlserver: sqlStatus,
      mongodb: mongoStatus
    }
  })
}

module.exports = { obtenerSalud }
