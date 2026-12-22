const { Router } = require('express')
const {
  obtenerServicios,
  obtenerServicioPorId,
  crearServicio,
  actualizarServicio,
  eliminarServicio
} = require('../controllers/servicios.controllers')

const router = Router()

router.get('/', obtenerServicios)
router.get('/:id', obtenerServicioPorId)
router.post('/', crearServicio)
router.put('/:id', actualizarServicio)
router.delete('/:id', eliminarServicio)

module.exports = router
