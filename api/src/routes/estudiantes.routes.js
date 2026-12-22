const { Router } = require('express')
const {
  obtenerEstudiantes,
  obtenerEstudiantePorId,
  crearEstudiante,
  actualizarEstudiante,
  eliminarEstudiante
} = require('../controllers/estudiantes.controllers')

const router = Router()

router.get('/', obtenerEstudiantes)
router.get('/:id', obtenerEstudiantePorId)
router.post('/', crearEstudiante)
router.put('/:id', actualizarEstudiante)
router.delete('/:id', eliminarEstudiante)

module.exports = router
