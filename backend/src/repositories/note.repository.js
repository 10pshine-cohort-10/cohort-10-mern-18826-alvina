const pool= require('../config/db')

// Search HTML tags par nahi, dikhne wale text par hoti hai:
// block tags ki jagah space, baqi tags hata do, phir entities wapas characters banao
const PLAIN_CONTENT = `replace(replace(replace(replace(
  regexp_replace(regexp_replace(regexp_replace(content,
    '</(p|h[1-3]|li|blockquote|pre)>|<br[^>]*>', ' ', 'g'),
    '<[^>]+>', '', 'g'),
    '[[:space:]]+', ' ', 'g'),
  '&lt;', '<'), '&gt;', '>'), '&quot;', '"'), '&amp;', '&')`

const create= async({userId, title, content})=>{
  const {rows}=await pool.query("INSERT INTO notes(user_id,title,content) VALUES($1,$2,$3) RETURNING id,title,content,created_at,updated_at",[userId,title,content])
  return rows[0]
}

const update=async({id,userId,title,content})=>{
  const {rows}= await pool.query("UPDATE notes SET title=$3, content=$4, updated_at=NOW() WHERE id=$1 AND user_id=$2 RETURNING id,title,content,created_at,updated_at",[id,userId,title,content])
  return rows[0]||null
}

const remove= async(id, userId)=>{
  const result= await pool.query("DELETE FROM notes WHERE id=$1 AND user_id=$2",[id,userId])
  return result.rowCount>0
}

const findAllByUser= async(userId,{limit,offset,search})=>{
  if (search) {
    const pattern=`%${search.replace(/[\\%_]/g, '\\$&')}%`
    const {rows}= await pool.query(
      `SELECT id,title,content,created_at,updated_at FROM notes WHERE user_id=$1 AND (title ILIKE $2 OR ${PLAIN_CONTENT} ILIKE $2) ORDER BY updated_at DESC, id DESC LIMIT $3 OFFSET $4`,
      [userId,pattern,limit,offset]
    )
    return rows
  }
  const {rows}= await pool.query('SELECT id,title,content,created_at,updated_at FROM notes WHERE user_id=$1 ORDER BY updated_at DESC, id DESC LIMIT $2 OFFSET $3',[userId,limit,offset])
  return rows
}

const findByIdAndUser= async(id,userId)=>{
  const {rows}= await pool.query('SELECT id,title,content,created_at,updated_at FROM notes WHERE id=$1 AND user_id=$2',[id,userId])
  return rows[0]||null
}

module.exports={create,update,remove,findAllByUser,findByIdAndUser}