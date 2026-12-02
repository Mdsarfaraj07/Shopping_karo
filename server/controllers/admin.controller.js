import OrderModel from "../models/order.model.js"
import ProductModel from "../models/product.model.js"
import UserModel from "../models/user.model.js"
import findNearestDeliveryAgent from "../utils/findNearestDeliveryAgent.js"

export const getAdminOverviewController = async(request,response)=>{
    try {
        const [users,products,orders,pendingSellers,unassignedOrders,revenue] = await Promise.all([
            UserModel.countDocuments({ role : { $ne : "ADMIN" } }),
            ProductModel.countDocuments(),
            OrderModel.countDocuments(),
            UserModel.countDocuments({ "seller_application.status" : "PENDING" }),
            OrderModel.countDocuments({ delivery_status : "UNASSIGNED" }),
            OrderModel.aggregate([
                { $match : { payment_status : { $in : ["PAID","CASH ON DELIVERY"] } } },
                { $group : { _id : null, total : { $sum : "$totalAmt" } } }
            ])
        ])

        return response.json({
            message : "Admin overview",
            error : false,
            success : true,
            data : {
                users,
                products,
                orders,
                pendingSellers,
                unassignedOrders,
                revenue : revenue[0]?.total || 0
            }
        })
    } catch (error) {
        return response.status(500).json({
            message : error.message || "Unable to load admin overview",
            error : true,
            success : false
        })
    }
}

export const getSellerApplicationsController = async(request,response)=>{
    try {
        const applications = await UserModel.find({
            "seller_application.status" : "PENDING"
        }).select("name email seller_application createdAt").sort({ createdAt : 1 })

        return response.json({
            message : "Pending seller applications",
            error : false,
            success : true,
            data : applications
        })
    } catch (error) {
        return response.status(500).json({
            message : error.message || "Unable to load seller applications",
            error : true,
            success : false
        })
    }
}

export const reviewSellerApplicationController = async(request,response)=>{
    try {
        const { decision } = request.body
        if(!["APPROVE","REJECT"].includes(decision)){
            return response.status(400).json({
                message : "Decision must be APPROVE or REJECT",
                error : true,
                success : false
            })
        }

        const user = await UserModel.findOne({
            _id : request.params.userId,
            "seller_application.status" : "PENDING",
            role : "USER"
        })

        if(!user){
            return response.status(404).json({
                message : "Pending seller application not found",
                error : true,
                success : false
            })
        }

        user.seller_application.status = decision === "APPROVE" ? "APPROVED" : "REJECTED"
        user.seller_application.reviewed_at = new Date()
        user.seller_application.reviewed_by = request.userId
        if(decision === "APPROVE"){
            user.role = "SELLER"
        }
        await user.save()

        return response.json({
            message : decision === "APPROVE" ? "Seller approved" : "Seller application rejected",
            error : false,
            success : true
        })
    } catch (error) {
        return response.status(500).json({
            message : error.message || "Unable to review seller application",
            error : true,
            success : false
        })
    }
}

export const getStaffCandidatesController = async(request,response)=>{
    try {
        const users = await UserModel.find({
            role : { $in : ["USER","LOGISTICS"] }
        }).select("name email role status delivery_location").sort({ createdAt : -1 }).limit(200)

        return response.json({
            message : "Staff candidates",
            error : false,
            success : true,
            data : users
        })
    } catch (error) {
        return response.status(500).json({
            message : error.message || "Unable to load staff accounts",
            error : true,
            success : false
        })
    }
}

export const updateLogisticsRoleController = async(request,response)=>{
    try {
        const { enabled } = request.body
        if(typeof enabled !== "boolean"){
            return response.status(400).json({
                message : "Provide enabled as a boolean",
                error : true,
                success : false
            })
        }

        const user = await UserModel.findById(request.params.userId)
        if(!user || !["USER","LOGISTICS"].includes(user.role)){
            return response.status(404).json({
                message : "Eligible user not found",
                error : true,
                success : false
            })
        }

        if(enabled && user.seller_application?.status === "PENDING"){
            return response.status(409).json({
                message : "Review the seller application before assigning another role",
                error : true,
                success : false
            })
        }

        if(!enabled && user.role === "LOGISTICS"){
            const activeDeliveries = await OrderModel.countDocuments({
                delivery_agent : user._id,
                delivery_status : { $nin : ["DELIVERED","CANCELLED"] }
            })
            if(activeDeliveries){
                return response.status(409).json({
                    message : "Reassign active deliveries before removing this agent",
                    error : true,
                    success : false
                })
            }
        }

        user.role = enabled ? "LOGISTICS" : "USER"
        await user.save()

        return response.json({
            message : enabled ? "Logistics agent enabled" : "Logistics agent disabled",
            error : false,
            success : true
        })
    } catch (error) {
        return response.status(500).json({
            message : error.message || "Unable to update logistics role",
            error : true,
            success : false
        })
    }
}

export const getAdminOrdersController = async(request,response)=>{
    try {
        const orders = await OrderModel.find()
            .populate("userId", "name email")
            .populate("delivery_address", "address_line city state pincode country latitude longitude")
            .populate("delivery_agent", "name email")
            .sort({ createdAt : -1 })
            .limit(100)

        return response.json({
            message : "Recent orders",
            error : false,
            success : true,
            data : orders
        })
    } catch (error) {
        return response.status(500).json({
            message : error.message || "Unable to load orders",
            error : true,
            success : false
        })
    }
}

export const assignNearestAgentController = async(request,response)=>{
    try {
        const order = await OrderModel.findById(request.params.orderId)
            .populate("delivery_address", "latitude longitude")
        if(!order){
            return response.status(404).json({
                message : "Order not found",
                error : true,
                success : false
            })
        }

        if(order.delivery_status !== "UNASSIGNED"){
            return response.status(409).json({
                message : "Order is already assigned",
                error : true,
                success : false
            })
        }

        const agentId = await findNearestDeliveryAgent(order.delivery_address)
        if(!agentId){
            return response.status(409).json({
                message : "No active logistics agent with saved coordinates is available",
                error : true,
                success : false
            })
        }

        order.delivery_agent = agentId
        order.delivery_status = "ASSIGNED"
        order.status_history.push({
            status : "ASSIGNED",
            changed_by : request.userId
        })
        await order.save()

        return response.json({
            message : "Nearest logistics agent assigned",
            error : false,
            success : true,
            data : order
        })
    } catch (error) {
        return response.status(500).json({
            message : error.message || "Unable to assign a logistics agent",
            error : true,
            success : false
        })
    }
}

export const updateAdminOrderStatusController = async(request,response)=>{
    try {
        const { status } = request.body
        if(!["PACKED","CANCELLED"].includes(status)){
            return response.status(400).json({
                message : "Admin can set PACKED or CANCELLED",
                error : true,
                success : false
            })
        }

        const order = await OrderModel.findById(request.params.orderId)
        if(!order){
            return response.status(404).json({
                message : "Order not found",
                error : true,
                success : false
            })
        }

        if(status === "PACKED" && !["ASSIGNED","PACKED"].includes(order.delivery_status)){
            return response.status(409).json({
                message : "Assign a logistics agent before marking the order packed",
                error : true,
                success : false
            })
        }
        if(status === "CANCELLED" && order.delivery_status === "DELIVERED"){
            return response.status(409).json({
                message : "Delivered orders cannot be cancelled",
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
            message : "Order status updated",
            error : false,
            success : true
        })
    } catch (error) {
        return response.status(500).json({
            message : error.message || "Unable to update order status",
            error : true,
            success : false
        })
    }
}
