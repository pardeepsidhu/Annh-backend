import express from "express"
import cors from "cors"
import { config } from "dotenv"
import { AuthRouter } from "./auth/auth.route.js"
import { VideoRouter } from "./video/vidoe.route.js"



const PORT = process.env.PORT || 8080
const app = express()


config({
    path:"./.env"
})
app.use(express.json())
app.use(cors({
    methods:"*",
    origin:"*"
}))

app.get('/',(req,res)=>res.json({status:"ok"}))
app.use("/api/v1/auth",AuthRouter)
app.use("/api/v1/video",VideoRouter)


app.listen(PORT,()=>{
    console.log("App is running at port : ",PORT)
})