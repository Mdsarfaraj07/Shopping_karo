import UserModel from "../models/user.model.js"

const requireRole = (...roles) => async(request,response,next)=>{
    try {
        const user = await UserModel.findById(request.userId).select("role status")

        if(!user || user.status !== "Active" || !roles.includes(user.role)){
            return response.status(403).json({
                message : "Permission denied",
                error : true,
                success : false
            })
        }

        request.userRole = user.role
        next()
    } catch (error) {
        return response.status(500).json({
            message : error.message || "Unable to verify permissions",
            error : true,
            success : false
        })
    }
}

export default requireRole
