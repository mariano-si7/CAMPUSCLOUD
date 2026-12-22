const { ObjectId } = require('mongodb')
const { getDb } = require('../config/mongodb')

const collectionName = 'catalogo_servicios'

const obtenerServicios = async (_req, res) => {
  const servicios = await getDb()
    .collection(collectionName)
    .find({})
    .sort({ nombre: 1 })
    .toArray()

  res.json({
    total: servicios.length,
    datos: servicios
  })
}

const obtenerServicioCatalogoPorId = async (req, res) => {
  const { id } = req.params

  if (typeof id !== 'string' || !/^[a-fA-F0-9]{24}$/.test(id) || !ObjectId.isValid(id)) {
    return res.status(400).json({
      mensaje: 'El identificador proporcionado no es válido'
    })
  }

  const servicio = await getDb()
    .collection(collectionName)
    .findOne({ _id: new ObjectId(id) })

  if (!servicio) {
    return res.status(404).json({
      mensaje: 'El servicio no fue encontrado en el catálogo'
    })
  }

  res.json({
    datos: servicio
  })
}

const crearServicio = async (req, res) => {
  const { codigo, nombre, categoria, activo = true, modalidades = [], caracteristicas = {} } = req.body

  if (!codigo || !nombre || !categoria) {
    return res.status(400).json({
      mensaje: 'codigo, nombre y categoria son obligatorios'
    })
  }

  const servicio = {
    codigo,
    nombre,
    categoria,
    activo,
    modalidades,
    caracteristicas,
    creadoEn: new Date()
  }

  const resultado = await getDb().collection(collectionName).insertOne(servicio)

  res.status(201).json({
    mensaje: 'Servicio creado',
    id: resultado.insertedId,
    datos: servicio
  })
}

module.exports = { obtenerServicios, obtenerServicioCatalogoPorId, crearServicio }
