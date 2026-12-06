const dotenv= require('dotenv')
dotenv.config()

if (!process.env.JWT_SECRET || !process.env.JWT_SECRET.trim()) {
  console.error('JWT_SECRET is not set')
  process.exit(1)
}

const app= require('./app')
const pool= require('./config/db')

pool.query('SELECT 1', (err)=>{
  if(err){
     console.error('Database connection error', err.message)
     process.exitCode = 1
     return pool.end()
  }
console.log('Database connected successfully');
const PORT= process.env.PORT || 5000
app.listen(PORT,(error)=>{
  if(error){
    console.error('Server error', error.message)
    process.exitCode = 1
    return pool.end()
  }
  console.log(`server is running on port ${PORT}`)
})
})