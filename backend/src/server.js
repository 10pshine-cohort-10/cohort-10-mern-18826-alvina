const app= require('./app')
const dotenv= require('dotenv')
dotenv.config()
const pool= require('./config/db')

pool.query('SELECT 1', (err)=>{
  if(err)
    return console.error('Database connection error', err.message)

console.log('Database connected successfully');
const PORT= process.env.PORT || 5000
app.listen(PORT,()=>{
  console.log(`server is running on port ${PORT}`)
})
})