const express= require('express')
const cors= require('cors')
const routes= require('./routes/auth.routes')
const {notFound,errorHandler}= require('./middlewares/errorHandler')
const noteRoutes= require('./routes/notes.routes')

const app= express()

app.use(express.json())
app.use(cors())
app.get('/',(req,res)=>{
  res.json({
     success:true,
    message:'server is running'
  })
})

app.use('/auth',routes)
app.use('/notes',noteRoutes)
app.use(notFound)
app.use(errorHandler)



module.exports= app


