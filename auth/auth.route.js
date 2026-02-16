import { Router } from "express";
import { getMe, Signin, signup } from "./auth.service.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { upload } from "../middleware/multer.middleware.js";
const router=Router()

router.post('/signup',upload.single('image'),signup)
router.post('/signin',Signin)
router.get('/me',authenticate,getMe)

export { router as AuthRouter}


