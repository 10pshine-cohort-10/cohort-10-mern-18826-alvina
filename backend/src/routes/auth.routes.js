const express = require('express');

const authController= require('../controllers/auth.controller')
const {authenticate}= require('../middlewares/auth.middleware')
const router= express.Router()

router.post('/register', authController.registerUser)
router.post('/login',authController.loginUser)
router.post('/logout',authenticate, authController.logoutUser)
router.get('/me',authenticate, authController.getUser)


module.exports= router