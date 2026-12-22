const { sql, getSqlPool } = require('../config/sqlserver')
const { parsePositiveInt, insertRecord } = require('../utils/sql-helpers')

const obtenerServicios = async (_req, res) => {
  const pool = getSqlPool()
  const result = await pool
    .request()
    .query('SELECT id_servicio, nombre, descripcion FROM dbo.Servicios ORDER BY id_servicio')

  res.json({
    total: result.recordset.length,
    datos: result.recordset
  })
}

const obtenerServicioPorId = async (req, res) => {
  const id = parsePositiveInt(req.params.id)
  if (!id) {
    return res.status(400).json({ mensaje: 'El id del servicio debe ser un entero positivo' })
  }

  const pool = getSqlPool()
  const result = await pool
    .request()
    .input('id_servicio', sql.Int, id)
    .query('SELECT id_servicio, nombre, descripcion FROM dbo.Servicios WHERE id_servicio = @id_servicio')

  if (result.recordset.length === 0) {
    return res.status(404).json({ mensaje: 'Servicio no encontrado' })
  }

  res.json({ datos: result.recordset[0] })
}

const crearServicio = async (req, res) => {
  const { id_servicio, nombre, descripcion = null } = req.body

  let parsedId
  if (id_servicio !== undefined && id_servicio !== null) {
    parsedId = parsePositiveInt(id_servicio)
    if (!parsedId) {
      return res.status(400).json({ mensaje: 'id_servicio debe ser un entero positivo' })
    }
  }

  if (!nombre || !String(nombre).trim()) {
    return res.status(400).json({ mensaje: 'nombre es obligatorio' })
  }

  const pool = getSqlPool()
  const creado = await insertRecord(pool, {
    table: 'Servicios',
    idColumn: 'id_servicio',
    providedId: parsedId,
    columns: ['nombre', 'descripcion'],
    bindInputs: (request) => {
      request.input('nombre', sql.VarChar(100), String(nombre).trim())
      request.input(
        'descripcion',
        sql.VarChar(200),
        descripcion !== null && descripcion !== undefined ? String(descripcion).trim() : null
      )
    }
  })

  res.status(201).json({
    mensaje: 'Servicio creado',
    datos: creado
  })
}

const actualizarServicio = async (req, res) => {
  const id = parsePositiveInt(req.params.id)
  if (!id) {
    return res.status(400).json({ mensaje: 'El id del servicio debe ser un entero positivo' })
  }

  const { nombre, descripcion } = req.body
  const hasNombre = Object.hasOwn(req.body, 'nombre')
  const hasDescripcion = Object.hasOwn(req.body, 'descripcion')

  if (!hasNombre && !hasDescripcion) {
    return res.status(400).json({
      mensaje: 'Debes enviar al menos un campo para actualizar (nombre o descripcion)'
    })
  }

  if (hasNombre && (!nombre || !String(nombre).trim())) {
    return res.status(400).json({ mensaje: 'nombre no puede estar vacío' })
  }

  const pool = getSqlPool()
  const result = await pool
    .request()
    .input('id_servicio', sql.Int, id)
    .input('nombre', sql.VarChar(100), hasNombre ? String(nombre).trim() : null)
    .input('update_descripcion', sql.Bit, hasDescripcion ? 1 : 0)
    .input(
      'descripcion',
      sql.VarChar(200),
      hasDescripcion && descripcion !== null && descripcion !== undefined ? String(descripcion).trim() : null
    )
    .query(`
      UPDATE dbo.Servicios
      SET
        nombre = COALESCE(@nombre, nombre),
        descripcion = CASE WHEN @update_descripcion = 1 THEN @descripcion ELSE descripcion END
      OUTPUT INSERTED.*
      WHERE id_servicio = @id_servicio
    `)

  if (result.recordset.length === 0) {
    return res.status(404).json({ mensaje: 'Servicio no encontrado' })
  }

  res.json({
    mensaje: 'Servicio actualizado',
    datos: result.recordset[0]
  })
}

const eliminarServicio = async (req, res) => {
  const id = parsePositiveInt(req.params.id)
  if (!id) {
    return res.status(400).json({ mensaje: 'El id del servicio debe ser un entero positivo' })
  }

  const pool = getSqlPool()
  const result = await pool
    .request()
    .input('id_servicio', sql.Int, id)
    .query('DELETE FROM dbo.Servicios OUTPUT DELETED.* WHERE id_servicio = @id_servicio')

  if (result.recordset.length === 0) {
    return res.status(404).json({ mensaje: 'Servicio no encontrado' })
  }

  res.json({
    mensaje: 'Servicio eliminado',
    datos: result.recordset[0]
  })
}

module.exports = {
  obtenerServicios,
  obtenerServicioPorId,
  crearServicio,
  actualizarServicio,
  eliminarServicio
}
