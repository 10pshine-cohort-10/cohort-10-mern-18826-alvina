const sanitizeHtml=require('sanitize-html')
const noteRepository=require('../repositories/note.repository')
const {AppError}= require('../middlewares/errorHandler')

const SANITIZE_OPTIONS={
  allowedTags:[ 'p','br','strong', 'b', 'em', 'i', 'u', 's','ul', 'ol', 'li','blockquote', 'h1', 'h2', 'h3','code', 'pre', 'a',],
  allowedAttributes: { a: ['href', 'target', 'rel'] },
  allowedSchemes: ['http', 'https', 'mailto'],
  transformTags: {
    a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer' }),
  },
}

const cleanContent= (content)=>{
  return sanitizeHtml(content,SANITIZE_OPTIONS)
}

const toNote=(note)=>({
  id:note.id,
  title:note.title,
  content:note.content,
  createdAt:note.created_at,
  updatedAt:note.updated_at
})

const createNote= async({userId,title,content})=>{
  const note=await noteRepository.create({userId,title,content:cleanContent(content)})
  return toNote(note)
}

const updateNote=async({id,userId,content,title})=>{
  const note= await noteRepository.update({id,userId,content:cleanContent(content),title})
  if (!note) throw new AppError('Note not found', 404)
  return toNote(note)
}

const deleteNote= async(userId, id)=>{
  const deleted= await noteRepository.remove(id,userId)
  if(!deleted){
    throw new AppError('Note not found',404)
  }
}

const getNoteById=async(userId,id)=>{
  const note= await noteRepository.findByIdAndUser(id,userId)
  if (!note) throw new AppError('Note not found', 404)
  return toNote(note)
}

const getNotes= async(userId,{ limit, offset, search })=>{
  const options={limit,offset}
  if(search) options.search=search
  const rows= await noteRepository.findAllByUser(userId,options)
  return rows.map(toNote)
}

module.exports={createNote,updateNote,deleteNote,getNoteById,getNotes}
