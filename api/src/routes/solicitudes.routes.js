const { Router } = require('express')
const {
  obtenerSolicitudes,
  obtenerSolicitudPorId,
  crearSolicitud,
  actualizarSolicitud,
  eliminarSolicitud
} = require('../controllers/solicitudes.controllers')

const router = Router()

router.get('/', obtenerSolicitudes)
router.get('/:id', obtenerSolicitudPorId)
router.post('/', crearSolicitud)
router.put('/:id', actualizarSolicitud)
router.delete('/:id', eliminarSolicitud)

module.exports = router
