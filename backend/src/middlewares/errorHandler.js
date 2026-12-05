const logger= require('../config/logger')

class AppError extends Error{
  constructor(message, status=500, details=null)
  {
    super(message)
    this.status=status
    this.details=details
  }
}

const notFound= (req,res)=>{
  res.status(404).json({message:`route not found ${req.method} ${req.originalUrl}`})
}

const normalizeError=(err)=>{
  if(err.type==='entity.parse.failed') return {message:'Invalid JSON payload', status:400}
  if(err.code==='23505') return {message:'Duplicate entry', status:400}
  return {
    message: err.message, details: err.details, status: err.status || 500
  }
}

const errorHandler=(err, req,res,next)=>{
  if(res.headersSent){
    return next(err)
  }

  const {message, details, status}= normalizeError(err)
  const logContext={method:req.method, url:req.originalUrl, status, message, details}

  if(status>=500){
     logger.error({ ...logContext, err }, 'Unhandled server error');
    return res.status(status).json({ message: 'Internal server error' });
  }

  logger.warn(logContext, message);
  return res.status(status).json({
    message,
    ...(details && { errors: details }),
  });
}
module.exports={
  AppError, notFound, errorHandler
}