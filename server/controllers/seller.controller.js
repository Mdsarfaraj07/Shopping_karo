import OrderModel from "../models/order.model.js"
import ProductModel from "../models/product.model.js"
import UserModel from "../models/user.model.js"

export const applySellerController = async(request,response)=>{
    try {
        const { store_name, description } = request.body

        if(!store_name?.trim() || !description?.trim()){
            return response.status(400).json({
                message : "Provide a store name and description",
                error : true,
                success : false
            })
        }

        const user = await UserModel.findById(request.userId)
        if(!user || user.role !== "USER"){
            return response.status(403).json({
                message : "Only customer accounts can apply to become a seller",
                error : true,
                success : false
            })
        }

        if(user.seller_application?.status === "PENDING" || user.seller_application?.status === "APPROVED"){
            return response.status(409).json({
                message : "A seller application is already pending or approved",
                error : true,
                success : false
            })
        }

        user.seller_application = {
            store_name : store_name.trim(),
            description : description.trim(),
            status : "PENDING",
            reviewed_at : null,
            reviewed_by : null
        }
        await user.save()

        return response.status(201).json({
            message : "Seller application submitted for admin review",
            error : false,
            success : true,
            data : user.seller_application
        })
    } catch (error) {
        return response.status(500).json({
            message : error.message || "Unable to submit seller application",
            error : true,
            success : false
        })
    }
}

export const getSellerDashboardController = async(request,response)=>{
    try {
        const sellerId = request.userId
        const products = await ProductModel.find({ sellerId }).select("_id")
        const productIds = products.map(product => product._id)
        const [productCount,orders,orderCount] = await Promise.all([
            ProductModel.countDocuments({ sellerId }),
            OrderModel.find({ productId : { $in : productIds } })
                .populate("userId", "name")
                .populate("delivery_address", "city state pincode")
                .sort({ createdAt : -1 })
                .limit(100),
            OrderModel.countDocuments({ productId : { $in : productIds } })
        ])

        return response.json({
            message : "Seller dashboard",
            error : false,
            success : true,
            data : {
                productCount,
                orderCount,
                orders
            }
        })
    } catch (error) {
        return response.status(500).json({
            message : error.message || "Unable to load seller dashboard",
            error : true,
            success : false
        })
    }
}
