import OrderModel from "../models/order.model.js"
import UserModel from "../models/user.model.js"

const isCoordinate = (value,min,max)=>{
    if(value === "" || value === null || value === undefined){
        return false
    }
    const number = Number(value)
    return Number.isFinite(number) && number >= min && number <= max
}

export const updateDeliveryLocationController = async(request,response)=>{
    try {
        const { latitude, longitude } = request.body
        if(!isCoordinate(latitude,-90,90) || !isCoordinate(longitude,-180,180)){
            return response.status(400).json({
                message : "Provide valid latitude and longitude coordinates",
                error : true,
                success : false
            })
        }

        const user = await UserModel.findById(request.userId)
        if(!user){
            return response.status(404).json({
                message : "Delivery agent not found",
                error : true,
                success : false
            })
        }

        user.delivery_location = {
            latitude : Number(latitude),
            longitude : Number(longitude),
            updated_at : new Date()
        }
        await user.save()

        return response.json({
            message : "Delivery location updated",
            error : false,
            success : true,
            data : user.delivery_location
        })
    } catch (error) {
        return response.status(500).json({
            message : error.message || "Unable to update delivery location",
            error : true,
            success : false
        })
    }
}

export const getAssignedDeliveriesController = async(request,response)=>{
    try {
        const orders = await OrderModel.find({ delivery_agent : request.userId })
            .populate("userId", "name mobile")
            .populate("delivery_address", "address_line city state pincode country mobile latitude longitude")
            .sort({ createdAt : -1 })
            .limit(100)

        return response.json({
            message : "Assigned deliveries",
            error : false,
            success : true,
            data : orders
        })
    } catch (error) {
        return response.status(500).json({
            message : error.message || "Unable to load deliveries",
            error : true,
            success : false
        })
    }
}

export const updateDeliveryStatusController = async(request,response)=>{
    try {
        const { status } = request.body
        const transitions = {
            ASSIGNED : ["PICKED_UP"],
            PACKED : ["PICKED_UP"],
            PICKED_UP : ["OUT_FOR_DELIVERY"],
            OUT_FOR_DELIVERY : ["DELIVERED"]
        }

        const order = await OrderModel.findOne({
            _id : request.params.orderId,
            delivery_agent : request.userId
        })

        if(!order){
            return response.status(404).json({
                message : "Assigned delivery not found",
                error : true,
                success : false
            })
        }

        if(!transitions[order.delivery_status]?.includes(status)){
            return response.status(400).json({
                message : "Invalid delivery status transition",
                error : true,
                success : false
            })
        }

        order.delivery_status = status
        order.status_history.push({
            status,
            changed_by : request.userId
        })
        await order.save()

        return response.json({
            message : "Delivery status updated",
            error : false,
            success : true,
            data : order
        })
    } catch (error) {
        return response.status(500).json({
            message : error.message || "Unable to update delivery status",
            error : true,
            success : false
        })
    }
}
