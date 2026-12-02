import { Router } from 'express'
import auth from '../middleware/auth.js'
import { AddCategoryController, deleteCategoryController, getCategoryController, updateCategoryController } from '../controllers/category.controller.js'
import requireRole from '../middleware/requireRole.js'

const categoryRouter = Router()

categoryRouter.post("/add-category",auth,requireRole("ADMIN"),AddCategoryController)
categoryRouter.get('/get',getCategoryController)
categoryRouter.put('/update',auth,requireRole("ADMIN"),updateCategoryController)
categoryRouter.delete("/delete",auth,requireRole("ADMIN"),deleteCategoryController)

export default categoryRouter