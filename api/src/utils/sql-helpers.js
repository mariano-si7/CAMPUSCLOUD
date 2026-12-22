const { sql } = require('../config/sqlserver')

const identityCache = new Map()

const MAX_SQL_INT = 2147483647

const parsePositiveInt = (value) => {
  const num = Number(value)
  if (!Number.isInteger(num) || num < 1 || num > MAX_SQL_INT) {
    return null
  }
  return num
}

const isIdentityColumn = async (pool, fullTableName, idColumn) => {
  const cacheKey = `${fullTableName}.${idColumn}`
  if (identityCache.has(cacheKey)) {
    return identityCache.get(cacheKey)
  }

  const result = await pool
    .request()
    .input('tableName', sql.NVarChar(128), fullTableName)
    .input('columnName', sql.NVarChar(128), idColumn)
    .query('SELECT COLUMNPROPERTY(OBJECT_ID(@tableName), @columnName, \'IsIdentity\') AS isIdentity')

  const isIdentity = result.recordset[0]?.isIdentity === 1
  identityCache.set(cacheKey, isIdentity)
  return isIdentity
}

/**
 * Inserta un registro soportando tanto tablas con IDENTITY como tablas con llave primaria manual.
 */
const insertRecord = async (pool, { schema = 'dbo', table, idColumn, providedId, columns, bindInputs }) => {
  const fullTableName = `${schema}.${table}`
  const isIdentity = await isIdentityColumn(pool, fullTableName, idColumn)

  if (isIdentity) {
    const request = pool.request()
    bindInputs(request)
    const columnList = columns.join(', ')
    const valueList = columns.map((col) => `@${col}`).join(', ')
    const result = await request.query(
      `INSERT INTO ${fullTableName} (${columnList}) OUTPUT INSERTED.* VALUES (${valueList})`
    )
    return result.recordset[0]
  }

  const transaction = new sql.Transaction(pool)
  await transaction.begin()

  try {
    const request = new sql.Request(transaction)
    let idToUse = providedId

    if (idToUse === undefined || idToUse === null) {
      const nextResult = await request.query(
        `SELECT ISNULL(MAX(${idColumn}), 0) + 1 AS nextId FROM ${fullTableName} WITH (UPDLOCK, HOLDLOCK)`
      )
      idToUse = nextResult.recordset[0].nextId
    }

    const insertRequest = new sql.Request(transaction)
    insertRequest.input(idColumn, sql.Int, idToUse)
    bindInputs(insertRequest)

    const allColumns = [idColumn, ...columns]
    const columnList = allColumns.join(', ')
    const valueList = allColumns.map((col) => `@${col}`).join(', ')

    const insertResult = await insertRequest.query(
      `INSERT INTO ${fullTableName} (${columnList}) OUTPUT INSERTED.* VALUES (${valueList})`
    )

    await transaction.commit()
    return insertResult.recordset[0]
  } catch (error) {
    await transaction.rollback().catch(() => {})
    throw error
  }
}

const mapSqlError = (error) => {
  const code = error?.number ?? error?.originalError?.info?.number

  if (code === 2627 || code === 2601) {
    return {
      status: 409,
      mensaje: 'Ya existe un registro con el mismo identificador o valor único'
    }
  }

  if (code === 547) {
    return {
      status: 409,
      mensaje: 'Operación rechazada por restricción de integridad referencial o validación en SQL Server'
    }
  }

  return null
}

module.exports = { parsePositiveInt, insertRecord, mapSqlError }
