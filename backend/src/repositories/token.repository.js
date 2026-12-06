const pool= require('../config/db')

const revoke= async({jti, expiresAt})=>{
  await pool.query('INSERT INTO revoked_tokens (jti, expires_at) VALUES ($1, $2) ON CONFLICT (jti) DO NOTHING',[jti, expiresAt])
}

const isRevoked=async(jti)=>{
  const {rows}= await pool.query('SELECT 1 FROM revoked_tokens WHERE jti=$1',[jti])
  return rows.length>0
}

const deleteExpired=async()=>{
  await pool.query('DELETE FROM revoked_tokens WHERE expires_at < NOW()')
}

module.exports={revoke, isRevoked, deleteExpired}