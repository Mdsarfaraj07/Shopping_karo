import UserModel from "../models/user.model.js"

const toRadians = (degrees)=>degrees * Math.PI / 180

const distanceInKilometers = (from,to)=>{
    const latitudeDelta = toRadians(to.latitude - from.latitude)
    const longitudeDelta = toRadians(to.longitude - from.longitude)
    const latitudeFrom = toRadians(from.latitude)
    const latitudeTo = toRadians(to.latitude)

    const rawValue = Math.sin(latitudeDelta / 2) ** 2
        + Math.cos(latitudeFrom) * Math.cos(latitudeTo)
        * Math.sin(longitudeDelta / 2) ** 2
    const value = Math.min(1,Math.max(0,rawValue))

    return 6371 * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value))
}

const findNearestDeliveryAgent = async(location)=>{
    if(!Number.isFinite(location?.latitude) || !Number.isFinite(location?.longitude)){
        return null
    }

    const agents = await UserModel.find({
        role : "LOGISTICS",
        status : "Active"
    }).select("_id delivery_location")

    const locatedAgents = agents.filter(agent =>
        Number.isFinite(agent.delivery_location?.latitude)
        && Number.isFinite(agent.delivery_location?.longitude)
    )

    if(!locatedAgents.length){
        return null
    }

    locatedAgents.sort((left,right)=>{
        const leftDistance = distanceInKilometers(location,left.delivery_location)
        const rightDistance = distanceInKilometers(location,right.delivery_location)
        return leftDistance - rightDistance
    })

    return locatedAgents[0]._id
}

export default findNearestDeliveryAgent
