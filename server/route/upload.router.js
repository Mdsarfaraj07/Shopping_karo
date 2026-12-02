import { Router } from 'express'
import auth from '../middleware/auth.js'
import uploadImageController from '../controllers/uploadImage.controller.js'
import upload from '../middleware/multer.js'
import requireRole from '../middleware/requireRole.js'

const uploadRouter = Router()

uploadRouter.post("/upload",auth,requireRole("ADMIN","SELLER"),upload.single("image"),uploadImageController)

export default uploadRouter