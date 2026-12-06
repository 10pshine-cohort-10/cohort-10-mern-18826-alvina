const jwt= require('jsonwebtoken')
const {AppError}= require('./errorHandler')
const tokenRepository= require('../repositories/token.repository')

const authenticate= async(req,res,next)=>{
  const [schema,token]= (req.headers.authorization || '').split(' ');
  if(schema!=='Bearer'||!token){
    return next(new AppError('Authentication required',401))
  }

  if(!process.env.JWT_SECRET){
    return next(new AppError('JWT_SECRET is not set',500))
  }
  let payload
  try{
 payload=jwt.verify(token,process.env.JWT_SECRET,{ algorithms: ['HS256'],})
  }catch(err){
    return next(new AppError('Invalid or expired token', 401));
}

try {
    if (!payload.jti || (await tokenRepository.isRevoked(payload.jti))) {
      return next(new AppError('Invalid or expired token', 401))
    }
    req.userId = payload.sub
    req.tokenJti = payload.jti
    req.tokenExp = payload.exp
    return next()
  } catch (err) {
    return next(err)
  }
}
module.exports={authenticate}