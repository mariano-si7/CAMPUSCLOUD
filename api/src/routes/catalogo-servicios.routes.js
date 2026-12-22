const { Router } = require('express')
const {
  obtenerServicios,
  obtenerServicioCatalogoPorId,
  crearServicio
} = require('../controllers/catalogo-servicios.controllers')

const router = Router()

router.get('/', obtenerServicios)
router.get('/:id', obtenerServicioCatalogoPorId)
router.post('/', crearServicio)

module.exports = router
