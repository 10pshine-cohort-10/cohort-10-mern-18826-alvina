const {z}= require('zod')
const noteService=require('../services/note.service')
const logger=require('../config/logger')
const {AppError}=require('../middlewares/errorHandler')

const noteSchema=z.object({
  title:z.string().trim().min(1,'title is required').max(200,'title must be at most 200 characters'),

  content:z.string().max(1000000,'content is too long').default("")
})

const listQuerySchema= z.object({
  limit:z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
  search:z.string().trim().max(200,'search must be at most 200 characters').optional(),
})

const idSchema = z.coerce.number().int().positive().max(2147483647)

const validate=(schema,data)=>{
  const result= schema.safeParse(data)
  if(!result.success){
    const errors = result.error.issues.map((issue) => issue.message)
    throw new AppError('Validation failed', 400, errors)
  }
  return result.data
}

const parseId= (value)=>{
  const result=idSchema.safeParse(value)
   if (!result.success) throw new AppError('Invalid note id', 400)
  return result.data
}

const createNote= async(req,res,next)=>{
  try{
    const data= validate(noteSchema,req.body)
    const note=await noteService.createNote({userId:req.userId,...data})
    logger.info({userId: req.userId, noteId: note.id }, 'note created')
    res.status(201).json({ note })
  }catch(err){
    next(err)
  }
}

const updateNote= async(req,res,next)=>{
  try{
    const id=parseId(req.params.id)
    const data= validate(noteSchema,req.body)
    const note= await noteService.updateNote({userId:req.userId,id,...data})
    logger.info({ userId: req.userId, noteId: id }, 'note updated')
    res.status(200).json({ note })
  }catch(err){
    next(err)
  }
}

const deleteNote=async(req,res,next)=>{
  try{
    const id= parseId(req.params.id)
    await noteService.deleteNote(req.userId, id)
    logger.info({ userId: req.userId, noteId: id }, 'note deleted')
    res.status(200).json({ message: 'Note deleted successfully' })
  }catch(err){
    next(err)
  }
}
const getNotes = async (req, res, next) => {
  try {
    const query = validate(listQuerySchema, req.query)
    const notes = await noteService.getNotes(req.userId, query)
    res.status(200).json({ notes })
  } catch (err) {
    next(err)
  }
}

const getNote = async (req, res, next) => {
  try {
    const id = parseId(req.params.id)
    const note = await noteService.getNoteById(req.userId, id)
    res.status(200).json({ note })
  } catch (err) {
    next(err)
  }
}

module.exports={createNote,updateNote,deleteNote,getNote,getNotes}