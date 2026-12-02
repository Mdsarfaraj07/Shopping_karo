import { Router } from "express";
import auth from "../middleware/auth.js";
import { AddSubCategoryController, deleteSubCategoryController, getSubCategoryController, updateSubCategoryController } from "../controllers/subCategory.controller.js";
import requireRole from "../middleware/requireRole.js"

const subCategoryRouter = Router()

subCategoryRouter.post('/create',auth,requireRole("ADMIN"),AddSubCategoryController)
subCategoryRouter.post('/get',getSubCategoryController)
subCategoryRouter.put('/update',auth,requireRole("ADMIN"),updateSubCategoryController)
subCategoryRouter.delete('/delete',auth,requireRole("ADMIN"),deleteSubCategoryController)

export default subCategoryRouter