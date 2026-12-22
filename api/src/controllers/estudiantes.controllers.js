const { sql, getSqlPool } = require('../config/sqlserver')
const { parsePositiveInt, insertRecord } = require('../utils/sql-helpers')

const obtenerEstudiantes = async (_req, res) => {
  const pool = getSqlPool()
  const result = await pool
    .request()
    .query('SELECT id_estudiante, matricula, nombre, correo FROM dbo.Estudiantes ORDER BY id_estudiante')

  res.json({
    total: result.recordset.length,
    datos: result.recordset
  })
}

const obtenerEstudiantePorId = async (req, res) => {
  const id = parsePositiveInt(req.params.id)
  if (!id) {
    return res.status(400).json({ mensaje: 'El id del estudiante debe ser un entero positivo' })
  }

  const pool = getSqlPool()
  const result = await pool
    .request()
    .input('id_estudiante', sql.Int, id)
    .query('SELECT id_estudiante, matricula, nombre, correo FROM dbo.Estudiantes WHERE id_estudiante = @id_estudiante')

  if (result.recordset.length === 0) {
    return res.status(404).json({ mensaje: 'Estudiante no encontrado' })
  }

  res.json({ datos: result.recordset[0] })
}

const crearEstudiante = async (req, res) => {
  const { id_estudiante, matricula, nombre, correo } = req.body

  let parsedId
  if (id_estudiante !== undefined && id_estudiante !== null) {
    parsedId = parsePositiveInt(id_estudiante)
    if (!parsedId) {
      return res.status(400).json({ mensaje: 'id_estudiante debe ser un entero positivo' })
    }
  }

  if (!matricula || !nombre || !correo) {
    return res.status(400).json({
      mensaje: 'matricula, nombre y correo son obligatorios'
    })
  }

  const pool = getSqlPool()
  const creado = await insertRecord(pool, {
    table: 'Estudiantes',
    idColumn: 'id_estudiante',
    providedId: parsedId,
    columns: ['matricula', 'nombre', 'correo'],
    bindInputs: (request) => {
      request.input('matricula', sql.VarChar(20), String(matricula).trim())
      request.input('nombre', sql.VarChar(100), String(nombre).trim())
      request.input('correo', sql.VarChar(100), String(correo).trim())
    }
  })

  res.status(201).json({
    mensaje: 'Estudiante creado',
    datos: creado
  })
}

const actualizarEstudiante = async (req, res) => {
  const id = parsePositiveInt(req.params.id)
  if (!id) {
    return res.status(400).json({ mensaje: 'El id del estudiante debe ser un entero positivo' })
  }

  const { matricula, nombre, correo } = req.body
  if (matricula === undefined && nombre === undefined && correo === undefined) {
    return res.status(400).json({
      mensaje: 'Debes enviar al menos un campo para actualizar (matricula, nombre o correo)'
    })
  }

  if (
    (matricula !== undefined && !String(matricula).trim()) ||
    (nombre !== undefined && !String(nombre).trim()) ||
    (correo !== undefined && !String(correo).trim())
  ) {
    return res.status(400).json({ mensaje: 'Los campos matricula, nombre y correo no pueden estar vacíos' })
  }

  const pool = getSqlPool()
  const result = await pool
    .request()
    .input('id_estudiante', sql.Int, id)
    .input('matricula', sql.VarChar(20), matricula !== undefined ? String(matricula).trim() : null)
    .input('nombre', sql.VarChar(100), nombre !== undefined ? String(nombre).trim() : null)
    .input('correo', sql.VarChar(100), correo !== undefined ? String(correo).trim() : null)
    .query(`
      UPDATE dbo.Estudiantes
      SET
        matricula = COALESCE(@matricula, matricula),
        nombre = COALESCE(@nombre, nombre),
        correo = COALESCE(@correo, correo)
      OUTPUT INSERTED.*
      WHERE id_estudiante = @id_estudiante
    `)

  if (result.recordset.length === 0) {
    return res.status(404).json({ mensaje: 'Estudiante no encontrado' })
  }

  res.json({
    mensaje: 'Estudiante actualizado',
    datos: result.recordset[0]
  })
}

const eliminarEstudiante = async (req, res) => {
  const id = parsePositiveInt(req.params.id)
  if (!id) {
    return res.status(400).json({ mensaje: 'El id del estudiante debe ser un entero positivo' })
  }

  const pool = getSqlPool()
  const result = await pool
    .request()
    .input('id_estudiante', sql.Int, id)
    .query('DELETE FROM dbo.Estudiantes OUTPUT DELETED.* WHERE id_estudiante = @id_estudiante')

  if (result.recordset.length === 0) {
    return res.status(404).json({ mensaje: 'Estudiante no encontrado' })
  }

  res.json({
    mensaje: 'Estudiante eliminado',
    datos: result.recordset[0]
  })
}

module.exports = {
  obtenerEstudiantes,
  obtenerEstudiantePorId,
  crearEstudiante,
  actualizarEstudiante,
  eliminarEstudiante
}
