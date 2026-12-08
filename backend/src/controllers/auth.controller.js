const authService= require('../services/auth.service')
const {z}= require('zod')
const logger= require('../config/logger')
const {AppError}= require('../middlewares/errorHandler')
const PASSWORD_BYTES_MESSAGE = 'Password must be at most 72 bytes'
const isWithin72Bytes = (value) => Buffer.byteLength(value, 'utf8') <= 72

const registerSchema= z.object({

  name:z.string().trim().min(2,'Name must be 2 to 100 characters').max(100),
  email:z.string().trim().toLowerCase().email('Invalid email address'),
  password:z.string()
    .min(8, 'Password must be at least 8 characters')
    .refine(isWithin72Bytes, PASSWORD_BYTES_MESSAGE),
})

const loginSchema= z.object({
  email: z.string().trim().toLowerCase().email('Invalid email address'),
  password: z.string()
    .min(1, 'Password is required')
    .refine(isWithin72Bytes, PASSWORD_BYTES_MESSAGE),
});

const validate= (schema, data)=>{
  const result= schema.safeParse(data)
  if(!result.success){
    const errors= result.error.issues.map(err=>err.message);
    throw new AppError('Validation failed',400, errors)
  }
  return result.data
}


const registerUser= async(req,res, next)=>{
  try{
    const cleanData= validate(registerSchema, req.body)
    const user= await authService.registerUser(cleanData)
    logger.info({userId:user.user.id}, 'user registered')
    res.status(201).json({
      success:true,
      message:'User registered successfully',
      data:user
    })

  }catch(err){
    next(err)
  }
} 

const loginUser= async (req,res,next)=>{
  try{
    const cleanData= validate(loginSchema, req.body)
    const user=await authService.loginUser(cleanData)
    logger.info({userId: user.user.id}, 'user logged in')
    res.status(200).json(user)
  }catch(err){
    next(err)
  }
}

const logoutUser= async(req,res,next)=>{
  try{
    await authService.logoutUser({ jti: req.tokenJti, exp: req.tokenExp })
  logger.info({userId:req.userId}, 'user logged out')
    res.status(200).json({
      message:'User logged out successfully'})
    }catch(err){
      next(err)
    }
}

const getUser= async(req,res,next)=>{
  try{
    const user= await authService.getUser(req.userId)
    res.status(200).json({user})
  }catch(err){
    next(err)
  }
}
module.exports={registerUser,loginUser,logoutUser,getUser}