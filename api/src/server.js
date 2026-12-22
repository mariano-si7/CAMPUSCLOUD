const app = require('./app')
const env = require('./config/env')
const { connectMongo, closeMongo } = require('./config/mongodb')
const { connectSql, closeSql } = require('./config/sqlserver')

const start = async () => {
  const [sqlResult, mongoResult] = await Promise.allSettled([connectSql(), connectMongo()])

  if (sqlResult.status === 'rejected') {
    console.warn('Advertencia: no se pudo conectar a SQL Server al iniciar:', sqlResult.reason?.message)
  }

  if (mongoResult.status === 'rejected') {
    console.warn('Advertencia: no se pudo conectar a MongoDB al iniciar:', mongoResult.reason?.message)
  }

  if (sqlResult.status === 'rejected' && mongoResult.status === 'rejected') {
    throw new Error('No fue posible conectar a ninguna base de datos (SQL Server ni MongoDB)')
  }

  const server = app.listen(env.port, () => {
    console.log(`CampusCloud API escuchando en el puerto ${env.port}`)
  })

  const shutdown = async (signal) => {
    console.log(`\n${signal}: cerrando CampusCloud API`)
    server.close(async () => {
      await Promise.allSettled([closeSql(), closeMongo()])
      process.exit(0)
    })
  }

  process.once('SIGINT', () => shutdown('SIGINT'))
  process.once('SIGTERM', () => shutdown('SIGTERM'))
}

start().catch((error) => {
  console.error('No fue posible iniciar CampusCloud API:', error.message)
  process.exit(1)
})
