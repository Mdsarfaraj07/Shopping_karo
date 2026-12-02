import AddressModel from "../models/address.model.js";
import UserModel from "../models/user.model.js"; 

const getCoordinates = (latitude,longitude)=>{
    const hasLatitude = latitude !== undefined && latitude !== ""
    const hasLongitude = longitude !== undefined && longitude !== ""
    if(hasLatitude !== hasLongitude){
        throw new Error("Provide both latitude and longitude, or leave both blank")
    }
    if(!hasLatitude){
        return { latitude : null, longitude : null }
    }

    const parsedLatitude = Number(latitude)
    const parsedLongitude = Number(longitude)
    if(!Number.isFinite(parsedLatitude) || parsedLatitude < -90 || parsedLatitude > 90
        || !Number.isFinite(parsedLongitude) || parsedLongitude < -180 || parsedLongitude > 180){
        throw new Error("Provide valid latitude and longitude coordinates")
    }
    return { latitude : parsedLatitude, longitude : parsedLongitude }
}

export const addAddressController = async(request,response)=>{
    try {
        const userId = request.userId // middleware
        const { address_line , city, state, pincode, country,mobile,latitude,longitude } = request.body
        const coordinates = latitude === undefined && longitude === undefined
            ? {}
            : getCoordinates(latitude,longitude)

        const createAddress = new AddressModel({
            address_line,
            city,
            state,
            country,
            pincode,
            mobile,
            ...coordinates,
            userId : userId 
        })
        const saveAddress = await createAddress.save()

        const addUserAddressId = await UserModel.findByIdAndUpdate(userId,{
            $push : {
                address_details : saveAddress._id
            }
        })

        return response.json({
            message : "Address Created Successfully",
            error : false,
            success : true,
            data : saveAddress
        })

    } catch (error) {
        return response.status(error.message?.startsWith("Provide ") ? 400 : 500).json({
            message : error.message || error,
            error : true,
            success : false
        })
    }
}

export const getAddressController = async(request,response)=>{
    try {
        const userId = request.userId // middleware auth

        const data = await AddressModel.find({ userId : userId }).sort({ createdAt : -1})

        return response.json({
            data : data,
            message : "List of address",
            error : false,
            success : true
        })
    } catch (error) {
        return response.status(500).json({
            message : error.message || error ,
            error : true,
            success : false
        })
    }
}

export const updateAddressController = async(request,response)=>{
    try {
        const userId = request.userId // middleware auth 
        const { _id, address_line,city,state,country,pincode,mobile,latitude,longitude } = request.body 
        const coordinates = latitude === undefined && longitude === undefined
            ? {}
            : getCoordinates(latitude,longitude)

        const updateAddress = await AddressModel.updateOne({ _id : _id, userId : userId },{
            address_line,
            city,
            state,
            country,
            mobile,
            pincode,
            ...coordinates
        })

        if(!updateAddress.matchedCount){
            return response.status(404).json({
                message : "Address not found",
                error : true,
                success : false
            })
        }

        return response.json({
            message : "Address Updated",
            error : false,
            success : true,
            data : updateAddress
        })
    } catch (error) {
        return response.status(error.message?.startsWith("Provide ") ? 400 : 500).json({
            message : error.message || error,
            error : true,
            success : false
        })
    }
}

export const deleteAddresscontroller = async(request,response)=>{
    try {
        const userId = request.userId // auth middleware    
        const { _id } = request.body 

        const disableAddress = await AddressModel.updateOne({ _id : _id, userId},{
            status : false
        })

        return response.json({
            message : "Address remove",
            error : false,
            success : true,
            data : disableAddress
        })
    } catch (error) {
        return response.status(500).json({
            message : error.message || error,
            error : true,
            success : false
        })
    }
}

