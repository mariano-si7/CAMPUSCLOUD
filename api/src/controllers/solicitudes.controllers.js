const { sql, getSqlPool } = require('../config/sqlserver')
const { parsePositiveInt, insertRecord } = require('../utils/sql-helpers')

const SELECT_SOLICITUD_JOIN = `
  SELECT
    sol.id_solicitud,
    CONVERT(VARCHAR(10), sol.fecha, 23) AS fecha,
    sol.estado,
    e.id_estudiante,
    e.matricula,
    e.nombre AS estudiante_nombre,
    e.correo AS estudiante_correo,
    s.id_servicio,
    s.nombre AS servicio_nombre,
    s.descripcion AS servicio_descripcion
  FROM dbo.Solicitudes sol
  INNER JOIN dbo.Estudiantes e ON sol.id_estudiante = e.id_estudiante
  INNER JOIN dbo.Servicios s ON sol.id_servicio = s.id_servicio
`

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/

const isValidIsoDate = (value) => {
  if (!DATE_REGEX.test(value)) {
    return false
  }
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

const obtenerSolicitudes = async (req, res) => {
  const { estado, id_estudiante, id_servicio } = req.query
  const pool = getSqlPool()
  const request = pool.request()
  const conditions = []

  if (estado !== undefined && String(estado).trim()) {
    conditions.push('sol.estado = @estado')
    request.input('estado', sql.VarChar(30), String(estado).trim())
  }

  if (id_estudiante !== undefined) {
    const parsedStudentId = parsePositiveInt(id_estudiante)
    if (!parsedStudentId) {
      return res.status(400).json({ mensaje: 'El filtro id_estudiante debe ser un entero positivo' })
    }
    conditions.push('sol.id_estudiante = @id_estudiante')
    request.input('id_estudiante', sql.Int, parsedStudentId)
  }

  if (id_servicio !== undefined) {
    const parsedServiceId = parsePositiveInt(id_servicio)
    if (!parsedServiceId) {
      return res.status(400).json({ mensaje: 'El filtro id_servicio debe ser un entero positivo' })
    }
    conditions.push('sol.id_servicio = @id_servicio')
    request.input('id_servicio', sql.Int, parsedServiceId)
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''
  const result = await request.query(`${SELECT_SOLICITUD_JOIN} ${whereClause} ORDER BY sol.id_solicitud`)

  res.json({
    total: result.recordset.length,
    datos: result.recordset
  })
}

const obtenerSolicitudPorId = async (req, res) => {
  const id = parsePositiveInt(req.params.id)
  if (!id) {
    return res.status(400).json({ mensaje: 'El id de la solicitud debe ser un entero positivo' })
  }

  const pool = getSqlPool()
  const result = await pool
    .request()
    .input('id_solicitud', sql.Int, id)
    .query(`${SELECT_SOLICITUD_JOIN} WHERE sol.id_solicitud = @id_solicitud`)

  if (result.recordset.length === 0) {
    return res.status(404).json({ mensaje: 'Solicitud no encontrada' })
  }

  res.json({ datos: result.recordset[0] })
}

const existeRegistro = async (pool, tabla, columna, id) => {
  const result = await pool
    .request()
    .input('id', sql.Int, id)
    .query(`SELECT 1 AS existe FROM dbo.${tabla} WHERE ${columna} = @id`)
  return result.recordset.length > 0
}

const crearSolicitud = async (req, res) => {
  const { id_solicitud, id_estudiante, id_servicio, fecha, estado = 'Pendiente' } = req.body

  let parsedId
  if (id_solicitud !== undefined && id_solicitud !== null) {
    parsedId = parsePositiveInt(id_solicitud)
    if (!parsedId) {
      return res.status(400).json({ mensaje: 'id_solicitud debe ser un entero positivo' })
    }
  }

  const parsedStudentId = parsePositiveInt(id_estudiante)
  const parsedServiceId = parsePositiveInt(id_servicio)

  if (!parsedStudentId || !parsedServiceId) {
    return res.status(400).json({
      mensaje: 'id_estudiante e id_servicio son obligatorios y deben ser enteros positivos'
    })
  }

  const fechaFinal = fecha !== undefined && fecha !== null ? String(fecha).trim() : new Date().toISOString().slice(0, 10)
  if (!isValidIsoDate(fechaFinal)) {
    return res.status(400).json({ mensaje: 'fecha debe tener el formato válido YYYY-MM-DD' })
  }

  if (!estado || !String(estado).trim()) {
    return res.status(400).json({ mensaje: 'estado no puede estar vacío' })
  }

  const pool = getSqlPool()

  if (!(await existeRegistro(pool, 'Estudiantes', 'id_estudiante', parsedStudentId))) {
    return res.status(404).json({ mensaje: 'Estudiante no encontrado' })
  }

  if (!(await existeRegistro(pool, 'Servicios', 'id_servicio', parsedServiceId))) {
    return res.status(404).json({ mensaje: 'Servicio no encontrado' })
  }

  const creada = await insertRecord(pool, {
    table: 'Solicitudes',
    idColumn: 'id_solicitud',
    providedId: parsedId,
    columns: ['id_estudiante', 'id_servicio', 'fecha', 'estado'],
    bindInputs: (request) => {
      request.input('id_estudiante', sql.Int, parsedStudentId)
      request.input('id_servicio', sql.Int, parsedServiceId)
      request.input('fecha', sql.Date, fechaFinal)
      request.input('estado', sql.VarChar(30), String(estado).trim())
    }
  })

  const detalle = await pool
    .request()
    .input('id_solicitud', sql.Int, creada.id_solicitud)
    .query(`${SELECT_SOLICITUD_JOIN} WHERE sol.id_solicitud = @id_solicitud`)

  res.status(201).json({
    mensaje: 'Solicitud creada',
    datos: detalle.recordset[0] || creada
  })
}

const actualizarSolicitud = async (req, res) => {
  const id = parsePositiveInt(req.params.id)
  if (!id) {
    return res.status(400).json({ mensaje: 'El id de la solicitud debe ser un entero positivo' })
  }

  const { id_estudiante, id_servicio, fecha, estado } = req.body
  if (id_estudiante === undefined && id_servicio === undefined && fecha === undefined && estado === undefined) {
    return res.status(400).json({
      mensaje: 'Debes enviar al menos un campo para actualizar (id_estudiante, id_servicio, fecha o estado)'
    })
  }

  let parsedStudentId = null
  if (id_estudiante !== undefined) {
    parsedStudentId = parsePositiveInt(id_estudiante)
    if (!parsedStudentId) {
      return res.status(400).json({ mensaje: 'id_estudiante debe ser un entero positivo' })
    }
  }

  let parsedServiceId = null
  if (id_servicio !== undefined) {
    parsedServiceId = parsePositiveInt(id_servicio)
    if (!parsedServiceId) {
      return res.status(400).json({ mensaje: 'id_servicio debe ser un entero positivo' })
    }
  }

  let fechaValida = null
  if (fecha !== undefined) {
    fechaValida = String(fecha).trim()
    if (!isValidIsoDate(fechaValida)) {
      return res.status(400).json({ mensaje: 'fecha debe tener el formato válido YYYY-MM-DD' })
    }
  }

  if (estado !== undefined && !String(estado).trim()) {
    return res.status(400).json({ mensaje: 'estado no puede estar vacío' })
  }

  const pool = getSqlPool()

  if (parsedStudentId !== null && !(await existeRegistro(pool, 'Estudiantes', 'id_estudiante', parsedStudentId))) {
    return res.status(404).json({ mensaje: 'Estudiante no encontrado' })
  }

  if (parsedServiceId !== null && !(await existeRegistro(pool, 'Servicios', 'id_servicio', parsedServiceId))) {
    return res.status(404).json({ mensaje: 'Servicio no encontrado' })
  }

  const updated = await pool
    .request()
    .input('id_solicitud', sql.Int, id)
    .input('id_estudiante', sql.Int, parsedStudentId)
    .input('id_servicio', sql.Int, parsedServiceId)
    .input('fecha', sql.Date, fechaValida)
    .input('estado', sql.VarChar(30), estado !== undefined ? String(estado).trim() : null)
    .query(`
      UPDATE dbo.Solicitudes
      SET
        id_estudiante = COALESCE(@id_estudiante, id_estudiante),
        id_servicio = COALESCE(@id_servicio, id_servicio),
        fecha = COALESCE(@fecha, fecha),
        estado = COALESCE(@estado, estado)
      OUTPUT INSERTED.id_solicitud
      WHERE id_solicitud = @id_solicitud
    `)

  if (updated.recordset.length === 0) {
    return res.status(404).json({ mensaje: 'Solicitud no encontrada' })
  }

  const detalle = await pool
    .request()
    .input('id_solicitud', sql.Int, id)
    .query(`${SELECT_SOLICITUD_JOIN} WHERE sol.id_solicitud = @id_solicitud`)

  res.json({
    mensaje: 'Solicitud actualizada',
    datos: detalle.recordset[0]
  })
}

const eliminarSolicitud = async (req, res) => {
  const id = parsePositiveInt(req.params.id)
  if (!id) {
    return res.status(400).json({ mensaje: 'El id de la solicitud debe ser un entero positivo' })
  }

  const pool = getSqlPool()
  const result = await pool
    .request()
    .input('id_solicitud', sql.Int, id)
    .query('DELETE FROM dbo.Solicitudes OUTPUT DELETED.* WHERE id_solicitud = @id_solicitud')

  if (result.recordset.length === 0) {
    return res.status(404).json({ mensaje: 'Solicitud no encontrada' })
  }

  res.json({
    mensaje: 'Solicitud eliminada',
    datos: result.recordset[0]
  })
}

module.exports = {
  obtenerSolicitudes,
  obtenerSolicitudPorId,
  crearSolicitud,
  actualizarSolicitud,
  eliminarSolicitud
}
