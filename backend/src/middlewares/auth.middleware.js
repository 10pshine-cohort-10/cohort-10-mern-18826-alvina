const jwt= require('jsonwebtoken')
const {AppError}= require('./errorHandler')

const authenticate=(req,res,next)=>{
  const [schema,token]= (req.headers.authorization || '').split(' ');
  if(schema!=='Bearer'||!token){
    return next(new AppError('Authentication required',401))
  }

  if(!process.env.JWT_SECRET){
    return next(new AppError('JWT_SECRET is not set',500))
  }
  try{
    const payload=jwt.verify(token,process.env.JWT_SECRET,{ algorithms: ['HS256'],})
    req.userId=payload.sub
    return next()
  }catch(err){
    return next(new AppError('Invalid or expired token', 401));
}
}
module.exports={authenticate}