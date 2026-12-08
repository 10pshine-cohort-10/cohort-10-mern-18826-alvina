const pool= require('../config/db')

const create= async({name, email, passwordHash})=>{
  const {rows}= await pool.query('INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING  id,name,email, created_at',[name, email, passwordHash]);
  return rows[0]
}

const findbyEmail= async(email)=>{
  const {rows}= await pool.query("SELECT id, name, email, password_hash, created_at FROM users WHERE email=$1",[email])
  return rows[0] || null
}

const findbyId= async(userId)=>{
  const {rows}= await pool.query("SELECT id, name, email, created_at FROM users WHERE id=$1",[userId])
  return rows[0] || null
}
module.exports={create, findbyEmail, findbyId}