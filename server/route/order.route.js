import { Router } from 'express'
import auth from '../middleware/auth.js'
import { CashOnDeliveryOrderController, createRazorpayOrderController, getOrderDetailsController, verifyRazorpayPaymentController } from '../controllers/order.controller.js'

const orderRouter = Router()

orderRouter.post("/cash-on-delivery",auth,CashOnDeliveryOrderController)
orderRouter.post('/razorpay/create-order',auth,createRazorpayOrderController)
orderRouter.post('/razorpay/verify',auth,verifyRazorpayPaymentController)
orderRouter.get("/order-list",auth,getOrderDetailsController)

export default orderRouter