const express= require('express')
const noteController= require('../controllers/note.controller')
const {authenticate}= require("../middlewares/auth.middleware")

const router=express.Router()
router.use(authenticate)
router.post('/',noteController.createNote)
router.put('/:id',noteController.updateNote)
router.delete('/:id',noteController.deleteNote)
router.get('/',noteController.getNotes)
router.get('/:id',noteController.getNote)

module.exports=router
