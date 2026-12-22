const path = require('node:path')
const dotenv = require('dotenv')

dotenv.config({ path: path.resolve(__dirname, '../../.env') })

const required = (name) => {
  const value = process.env[name]

  if (!value) {
    throw new Error(`Falta la variable de entorno ${name}`)
  }

  return value
}

const parsePort = (value, name) => {
  const parsed = Number(value)

  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new Error(`${name} debe ser un puerto válido`)
  }

  return parsed
}

const parseBoolean = (value, defaultValue) => {
  if (value === undefined || value === '') {
    return defaultValue
  }

  return String(value).toLowerCase() === 'true'
}

const env = {
  port: parsePort(process.env.PORT || 3001, 'PORT'),
  mongo: {
    host: required('MONGO_HOST'),
    port: parsePort(required('MONGO_PORT'), 'MONGO_PORT'),
    user: required('MONGO_USER'),
    password: required('MONGO_PASSWORD'),
    database: required('MONGO_DATABASE'),
    authSource: required('MONGO_AUTH_SOURCE')
  },
  sql: {
    host: required('SQL_HOST'),
    port: parsePort(required('SQL_PORT'), 'SQL_PORT'),
    user: required('SQL_USER'),
    password: required('SQL_PASSWORD'),
    database: required('SQL_DATABASE'),
    encrypt: parseBoolean(process.env.SQL_ENCRYPT, false),
    trustServerCertificate: parseBoolean(process.env.SQL_TRUST_SERVER_CERTIFICATE, true)
  }
}

module.exports = env
