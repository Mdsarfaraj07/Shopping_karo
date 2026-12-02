import { Router } from "express"
import auth from "../middleware/auth.js"
import requireRole from "../middleware/requireRole.js"
import {
    getAssignedDeliveriesController,
    updateDeliveryLocationController,
    updateDeliveryStatusController
} from "../controllers/logistics.controller.js"

const logisticsRouter = Router()
logisticsRouter.use(auth,requireRole("LOGISTICS"))
logisticsRouter.get("/deliveries",getAssignedDeliveriesController)
logisticsRouter.patch("/location",updateDeliveryLocationController)
logisticsRouter.patch("/deliveries/:orderId/status",updateDeliveryStatusController)

export default logisticsRouter
