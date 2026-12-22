const sql = require('mssql')
const env = require('./env')

const config = {
  user: env.sql.user,
  password: env.sql.password,
  server: env.sql.host,
  port: env.sql.port,
  database: env.sql.database,
  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000
  },
  connectionTimeout: 15000,
  requestTimeout: 15000,
  options: {
    encrypt: env.sql.encrypt,
    trustServerCertificate: env.sql.trustServerCertificate
  }
}

let pool

const connectSql = async () => {
  if (pool && pool.connected) {
    return pool
  }

  const nuevoPool = new sql.ConnectionPool(config)

  nuevoPool.on('error', (error) => {
    console.error('Error en SQL Server:', error.message)
  })

  try {
    await nuevoPool.connect()
    await nuevoPool.request().query('SELECT 1 AS ok')
    pool = nuevoPool
    console.log(`SQL Server autenticado en ${env.sql.database} (${env.sql.user})`)
    return pool
  } catch (error) {
    await nuevoPool.close().catch(() => {})
    throw error
  }
}

const getSqlPool = () => {
  if (!pool || !pool.connected) {
    const error = new Error('SQL Server todavía no está conectado')
    error.statusCode = 503
    throw error
  }

  return pool
}

const isSqlConnected = () => Boolean(pool && pool.connected)

const closeSql = async () => {
  if (pool) {
    await pool.close()
    pool = null
  }
}

module.exports = { sql, connectSql, getSqlPool, isSqlConnected, closeSql }
