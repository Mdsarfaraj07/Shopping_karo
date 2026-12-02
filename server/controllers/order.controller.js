import crypto from "node:crypto"
import mongoose from "mongoose"
import AddressModel from "../models/address.model.js"
import CartProductModel from "../models/cartproduct.model.js"
import OrderModel from "../models/order.model.js"
import PaymentModel from "../models/payment.model.js"
import UserModel from "../models/user.model.js"
import findNearestDeliveryAgent from "../utils/findNearestDeliveryAgent.js"

const priceWithDiscount = (price,discount=0)=>{
    const amount = Number(price)
    const percent = Number(discount) || 0
    if(!Number.isFinite(amount) || amount <= 0 || !Number.isFinite(percent) || percent < 0 || percent > 100){
        throw Object.assign(new Error("A cart item has an invalid price"),{ statusCode : 400 })
    }
    return Math.max(0,amount - Math.ceil(amount * percent / 100))
}

const getCheckoutSnapshot = async(userId,addressId)=>{
    if(!mongoose.isValidObjectId(addressId)){
        throw Object.assign(new Error("Select a valid delivery address"),{ statusCode : 400 })
    }

    const address = await AddressModel.findOne({
        _id : addressId,
        userId,
        status : true
    })
    if(!address){
        throw Object.assign(new Error("Delivery address not found"),{ statusCode : 404 })
    }

    const cart = await CartProductModel.find({ userId }).populate("productId")
    if(!cart.length){
        throw Object.assign(new Error("Your cart is empty"),{ statusCode : 400 })
    }

    const items = cart.map(cartItem=>{
        const product = cartItem.productId
        if(!product || product.publish === false){
            throw Object.assign(new Error("A product in your cart is no longer available"),{ statusCode : 409 })
        }

        const quantity = Number(cartItem.quantity)
        const unitAmount = Math.round(priceWithDiscount(product.price,product.discount) * 100)
        if(!Number.isSafeInteger(quantity) || quantity < 1 || !Number.isSafeInteger(unitAmount) || unitAmount < 1){
            throw Object.assign(new Error("A cart item has an invalid quantity or price"),{ statusCode : 400 })
        }

        return {
            productId : product._id,
            name : product.name,
            image : product.image || [],
            quantity,
            unit_amount : unitAmount,
            line_amount : unitAmount * quantity
        }
    })

    const amount = items.reduce((total,item)=>total + item.line_amount,0)
    if(!Number.isSafeInteger(amount) || amount < 1){
        throw Object.assign(new Error("The checkout amount is invalid"),{ statusCode : 400 })
    }

    return { address, items, amount }
}

const createOrderDocuments = async({ userId,address,items,paymentId,paymentStatus })=>{
    const deliveryAgent = await findNearestDeliveryAgent(address)
    const deliveryStatus = deliveryAgent ? "ASSIGNED" : "UNASSIGNED"
    const orders = items.map(item=>({
        userId,
        orderId : `ORD-${new mongoose.Types.ObjectId()}`,
        productId : item.productId,
        product_details : {
            name : item.name,
            image : item.image
        },
        quantity : item.quantity,
        paymentId,
        payment_status : paymentStatus,
        delivery_address : address._id,
        subTotalAmt : item.line_amount / 100,
        totalAmt : item.line_amount / 100,
        delivery_agent : deliveryAgent,
        delivery_status : deliveryStatus,
        status_history : [{ status : deliveryStatus }]
    }))

    return OrderModel.insertMany(orders)
}

const clearCart = async(userId)=>{
    await Promise.all([
        CartProductModel.deleteMany({ userId }),
        UserModel.findByIdAndUpdate(userId,{ shopping_cart : [] })
    ])
}

const sendError = (response,error,fallback)=>{
    return response.status(error.statusCode || 500).json({
        message : error.message || fallback,
        error : true,
        success : false
    })
}

const hasRazorpayCredentials = ()=>{
    const keyId = process.env.RAZORPAY_KEY_ID
    const keySecret = process.env.RAZORPAY_KEY_SECRET
    return Boolean(
        keyId && keySecret
        && !/replace|placeholder/i.test(keyId)
        && !/replace|placeholder/i.test(keySecret)
    )
}

const getRazorpayClient = async()=>{
    if(!hasRazorpayCredentials()){
        throw Object.assign(new Error("Configure Razorpay test keys in the server environment"),{ statusCode : 503 })
    }
    const { default : Razorpay } = await import("razorpay")
    return new Razorpay({
        key_id : process.env.RAZORPAY_KEY_ID,
        key_secret : process.env.RAZORPAY_KEY_SECRET
    })
}

export async function CashOnDeliveryOrderController(request,response){
    try {
        const { addressId } = request.body
        const { address,items } = await getCheckoutSnapshot(request.userId,addressId)
        const generatedOrder = await createOrderDocuments({
            userId : request.userId,
            address,
            items,
            paymentId : "",
            paymentStatus : "CASH ON DELIVERY"
        })

        await clearCart(request.userId)
        return response.status(201).json({
            message : "Order successfully",
            error : false,
            success : true,
            data : generatedOrder
        })
    } catch (error) {
        return sendError(response,error,"Unable to create cash-on-delivery order")
    }
}

export async function createRazorpayOrderController(request,response){
    try {
        const { addressId } = request.body
        const { address,items,amount } = await getCheckoutSnapshot(request.userId,addressId)
        const razorpay = await getRazorpayClient()
        const gatewayOrder = await razorpay.orders.create({
            amount,
            currency : "INR",
            receipt : `blinket_${Date.now()}`,
            notes : {
                user_id : String(request.userId),
                address_id : String(address._id)
            }
        })

        await PaymentModel.create({
            userId : request.userId,
            addressId : address._id,
            razorpay_order_id : gatewayOrder.id,
            amount,
            currency : "INR",
            items
        })

        return response.status(201).json({
            message : "Razorpay order created",
            error : false,
            success : true,
            data : {
                keyId : process.env.RAZORPAY_KEY_ID,
                orderId : gatewayOrder.id,
                amount,
                currency : "INR"
            }
        })
    } catch (error) {
        return sendError(response,error,"Unable to create Razorpay order")
    }
}

export async function verifyRazorpayPaymentController(request,response){
    try {
        const razorpay = await getRazorpayClient()
        const {
            razorpay_order_id : razorpayOrderId,
            razorpay_payment_id : razorpayPaymentId,
            razorpay_signature : razorpaySignature
        } = request.body

        if(!razorpayOrderId || !razorpayPaymentId || !razorpaySignature){
            return response.status(400).json({
                message : "Missing Razorpay payment verification fields",
                error : true,
                success : false
            })
        }

        const payment = await PaymentModel.findOne({
            userId : request.userId,
            razorpay_order_id : razorpayOrderId
        })
        if(!payment){
            return response.status(404).json({
                message : "Payment order not found",
                error : true,
                success : false
            })
        }

        const expectedSignature = crypto
            .createHmac("sha256",process.env.RAZORPAY_KEY_SECRET)
            .update(`${razorpayOrderId}|${razorpayPaymentId}`)
            .digest("hex")
        const expectedBuffer = Buffer.from(expectedSignature,"hex")
        const receivedBuffer = Buffer.from(razorpaySignature,"hex")

        if(expectedBuffer.length !== receivedBuffer.length || !crypto.timingSafeEqual(expectedBuffer,receivedBuffer)){
            return response.status(400).json({
                message : "Razorpay signature verification failed",
                error : true,
                success : false
            })
        }

        if(payment.status !== "PAID"){
            let gatewayPayment = await razorpay.payments.fetch(razorpayPaymentId)
            if(gatewayPayment.order_id !== razorpayOrderId
                || gatewayPayment.amount !== payment.amount
                || gatewayPayment.currency !== payment.currency){
                return response.status(400).json({
                    message : "Razorpay payment does not match this order",
                    error : true,
                    success : false
                })
            }

            if(gatewayPayment.status === "authorized"){
                gatewayPayment = await razorpay.payments.capture(
                    razorpayPaymentId,
                    payment.amount,
                    payment.currency
                )
            }
            if(gatewayPayment.status !== "captured"){
                return response.status(409).json({
                    message : "Payment has not been captured",
                    error : true,
                    success : false
                })
            }

            let orders = await OrderModel.find({
                userId : request.userId,
                paymentId : razorpayPaymentId
            })
            if(!orders.length){
                const address = await AddressModel.findOne({
                    _id : payment.addressId,
                    userId : request.userId
                })
                if(!address){
                    return response.status(409).json({
                        message : "The saved delivery address is no longer available",
                        error : true,
                        success : false
                    })
                }
                orders = await createOrderDocuments({
                    userId : request.userId,
                    address,
                    items : payment.items,
                    paymentId : razorpayPaymentId,
                    paymentStatus : "PAID"
                })
            }

            payment.razorpay_payment_id = razorpayPaymentId
            payment.status = "PAID"
            await payment.save()
            await clearCart(request.userId)
            return response.json({
                message : "Payment verified and order placed",
                error : false,
                success : true,
                data : orders
            })
        }

        const existingOrders = await OrderModel.find({
            userId : request.userId,
            paymentId : razorpayPaymentId
        })
        return response.json({
            message : "Payment already verified",
            error : false,
            success : true,
            data : existingOrders
        })
    } catch (error) {
        return sendError(response,error,"Unable to verify Razorpay payment")
    }
}

export async function getOrderDetailsController(request,response){
    try {
        const orders = await OrderModel.find({ userId : request.userId })
            .sort({ createdAt : -1 })
            .populate("delivery_address")
            .populate("delivery_agent", "name")

        return response.json({
            message : "order list",
            data : orders,
            error : false,
            success : true
        })
    } catch (error) {
        return sendError(response,error,"Unable to load orders")
    }
}
