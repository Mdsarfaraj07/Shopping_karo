import { Router } from "express"
import auth from "../middleware/auth.js"
import requireRole from "../middleware/requireRole.js"
import {
    assignNearestAgentController,
    getAdminOrdersController,
    getAdminOverviewController,
    getSellerApplicationsController,
    getStaffCandidatesController,
    reviewSellerApplicationController,
    updateAdminOrderStatusController,
    updateLogisticsRoleController
} from "../controllers/admin.controller.js"

const adminRouter = Router()
adminRouter.use(auth,requireRole("ADMIN"))
adminRouter.get("/overview",getAdminOverviewController)
adminRouter.get("/seller-applications",getSellerApplicationsController)
adminRouter.patch("/seller-applications/:userId",reviewSellerApplicationController)
adminRouter.get("/staff",getStaffCandidatesController)
adminRouter.patch("/staff/:userId/logistics",updateLogisticsRoleController)
adminRouter.get("/orders",getAdminOrdersController)
adminRouter.post("/orders/:orderId/assign-nearest",assignNearestAgentController)
adminRouter.patch("/orders/:orderId/status",updateAdminOrderStatusController)

export default adminRouter
