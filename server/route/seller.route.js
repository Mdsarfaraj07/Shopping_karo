import { Router } from "express"
import auth from "../middleware/auth.js"
import requireRole from "../middleware/requireRole.js"
import { applySellerController, getSellerDashboardController } from "../controllers/seller.controller.js"

const sellerRouter = Router()
sellerRouter.post("/apply",auth,applySellerController)
sellerRouter.get("/dashboard",auth,requireRole("SELLER"),getSellerDashboardController)

export default sellerRouter
