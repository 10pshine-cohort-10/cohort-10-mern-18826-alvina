const bcrypt= require('bcryptjs')
const jwt= require('jsonwebtoken')
const userRepository= require('../repositories/user.repository')
const {AppError}= require('../middlewares/errorHandler')
const { randomUUID } = require('crypto')
const tokenRepository = require('../repositories/token.repository')
const logger= require("../config/logger")

const SALT_ROUNDS=10
const DUMMY_HASH=bcrypt.hashSync('dummy', SALT_ROUNDS)


const createAuthResponse=(user)=>{
  const secret = process.env.JWT_SECRET;
  if(!secret) throw new Error('JWT_SECRET is not set');
  const token= jwt.sign({ sub: String(user.id)},
  secret,
  { algorithm: 'HS256', expiresIn: '1h' , jwtid: randomUUID()  })
  return {
    user:{
      id:user.id,
      name:user.name,
      email:user.email,
      createdAt:user.created_at
    },token
  }
}

const registerUser= async({name, email,password})=>{
  const passwordHash= await bcrypt.hash(password, SALT_ROUNDS)
  try{
      const user= await userRepository.create({name, email, passwordHash})
      return createAuthResponse(user)
  }catch(err){
    if (err.code === '23505') {
      throw new AppError('Email already registered', 409)
    }
    throw err
  }}

  const loginUser= async({email,password})=>{
    const user= await userRepository.findbyEmail(email)
    const isMatch= await bcrypt.compare(password,user? user.password_hash:DUMMY_HASH)
    if(!user|| !isMatch){
      throw new AppError('Invalid email or password',401)
    }
    return createAuthResponse(user)
  }
  const getUser=async(userId)=>{
    const user=await userRepository.findbyId(userId)
    if(!user) throw new AppError('user not found',404)
      return {
    id:user.id,
    name:user.name,
    email: user.email,
    createdAt: user.created_at,
  }
  }

  const logoutUser= async({jti, exp})=>{
    await tokenRepository.revoke({jti,expiresAt:new Date(exp*1000)})
    try{
      await tokenRepository.deleteExpired()
    }catch(err){
      logger.warn({ err }, 'failed to delete expired revoked tokens')
    }
  }

  module.exports={registerUser,loginUser,getUser,logoutUser }