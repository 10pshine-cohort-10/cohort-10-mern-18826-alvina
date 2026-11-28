const app= require('./app')
const dotenv= require('dotenv')
dotenv.config()
const pool= require('./config/db')

pool.query('SELECT 1', (err)=>{
  if(err){
     console.error('Database connection error', err.message)
     process.exitCode = 1
     return pool.end()
  }
console.log('Database connected successfully');
const PORT= process.env.PORT || 5000
app.listen(PORT,()=>{
  if(err){
    console.error('Server error', err.message)
    process.exitCode = 1
    return pool.end()
  }
  console.log(`server is running on port ${PORT}`)
})
})