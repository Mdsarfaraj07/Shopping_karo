import crypto from "node:crypto"
import bcryptjs from "bcryptjs"
import dotenv from "dotenv"
import mongoose from "mongoose"
import AddressModel from "../models/address.model.js"
import CategoryModel from "../models/category.model.js"
import OrderModel from "../models/order.model.js"
import ProductModel from "../models/product.model.js"
import SubCategoryModel from "../models/subCategory.model.js"
import UserModel from "../models/user.model.js"

dotenv.config()

const demoUsers = [
    {
        key : "freshSeller",
        name : "Demo Seller - Green Basket",
        email : "seller.fresh.demo@example.test",
        role : "SELLER",
        mobile : 9000000001,
        storeName : "Green Basket Demo Store"
    },
    {
        key : "pantrySeller",
        name : "Demo Seller - Pantry House",
        email : "seller.pantry.demo@example.test",
        role : "SELLER",
        mobile : 9000000002,
        storeName : "Pantry House Demo Store"
    },
    {
        key : "homeSeller",
        name : "Demo Seller - Daily Home",
        email : "seller.home.demo@example.test",
        role : "SELLER",
        mobile : 9000000003,
        storeName : "Daily Home Demo Store"
    },
    {
        key : "buyer",
        name : "Demo Shopper",
        email : "shopper.demo@example.test",
        role : "USER",
        mobile : 9000000004
    },
    {
        key : "driver",
        name : "Demo Delivery Agent",
        email : "delivery.demo@example.test",
        role : "LOGISTICS",
        mobile : 9000000005,
        deliveryLocation : {
            latitude : 26.9124,
            longitude : 75.7873,
            updated_at : new Date()
        }
    }
]

const catalog = [
    { key : "bananas", seller : "freshSeller", category : "DEMO Fresh Produce", subCategory : "DEMO Fruits", name : "DEMO - Bananas", unit : "6 pcs", price : 55, discount : 5, imageUrl : "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=640&h=640&q=80" },
    { key : "tomatoes", seller : "freshSeller", category : "DEMO Fresh Produce", subCategory : "DEMO Vegetables", name : "DEMO - Tomatoes", unit : "500 g", price : 40, discount : 0, imageUrl : "https://images.unsplash.com/photo-1546094096-0df4bcaaa337?auto=format&fit=crop&w=640&h=640&q=80" },
    { key : "bread", seller : "freshSeller", category : "DEMO Fresh Produce", subCategory : "DEMO Bakery", name : "DEMO - Whole Wheat Bread", unit : "400 g", price : 48, discount : 5, imageUrl : "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=640&h=640&q=80" },
    { key : "rice", seller : "pantrySeller", category : "DEMO Grocery", subCategory : "DEMO Staples", name : "DEMO - Basmati Rice", unit : "1 kg", price : 145, discount : 10, imageUrl : "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=640&h=640&q=80" },
    { key : "oats", seller : "pantrySeller", category : "DEMO Grocery", subCategory : "DEMO Breakfast", name : "DEMO - Masala Oats", unit : "500 g", price : 95, discount : 0, imageUrl : "https://images.unsplash.com/photo-1517673132405-a56a62b18caf?auto=format&fit=crop&w=640&h=640&q=80" },
    { key : "peanutButter", seller : "pantrySeller", category : "DEMO Grocery", subCategory : "DEMO Spreads", name : "DEMO - Peanut Butter", unit : "340 g", price : 175, discount : 5, imageUrl : "/demo-product-images/peanut-butter.svg" },
    { key : "dishLiquid", seller : "homeSeller", category : "DEMO Home Care", subCategory : "DEMO Cleaning", name : "DEMO - Dishwash Liquid", unit : "500 ml", price : 115, discount : 0, imageUrl : "https://images.unsplash.com/photo-1583947215259-38e31be8751f?auto=format&fit=crop&w=640&h=640&q=80" },
    { key : "detergent", seller : "homeSeller", category : "DEMO Home Care", subCategory : "DEMO Laundry", name : "DEMO - Laundry Detergent", unit : "1 kg", price : 185, discount : 10, imageUrl : "https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=640&h=640&q=80" },
    { key : "paperTowels", seller : "homeSeller", category : "DEMO Home Care", subCategory : "DEMO Household", name : "DEMO - Paper Towels", unit : "4 rolls", price : 99, discount : 0, imageUrl : "https://images.unsplash.com/photo-1607619056574-7b8d3ee536b2?auto=format&fit=crop&w=640&h=640&q=80" }
]

const orderSeeds = [
    { key : "001", product : "bananas", quantity : 2, status : "DELIVERED", payment : "PAID", assigned : true },
    { key : "002", product : "tomatoes", quantity : 1, status : "OUT_FOR_DELIVERY", payment : "CASH ON DELIVERY", assigned : true },
    { key : "003", product : "bread", quantity : 1, status : "PACKED", payment : "PAID", assigned : true },
    { key : "004", product : "rice", quantity : 2, status : "ASSIGNED", payment : "CASH ON DELIVERY", assigned : true },
    { key : "005", product : "oats", quantity : 1, status : "UNASSIGNED", payment : "PAID", assigned : false },
    { key : "006", product : "detergent", quantity : 1, status : "DELIVERED", payment : "CASH ON DELIVERY", assigned : true },
    { key : "007", product : "peanutButter", quantity : 1, status : "PICKED_UP", payment : "PAID", assigned : true },
    { key : "008", product : "dishLiquid", quantity : 1, status : "ASSIGNED", payment : "CASH ON DELIVERY", assigned : true }
]

const ensureDemoUser = async(userDetails,reviewingAdminId)=>{
    const existing = await UserModel.findOne({ email : userDetails.email })
    if(existing){
        const sameSellerStore = !userDetails.storeName
            || existing.seller_application?.store_name === userDetails.storeName
        if(existing.name !== userDetails.name || existing.role !== userDetails.role || !sameSellerStore){
            throw new Error(`Refusing to overwrite the existing account ${userDetails.email}`)
        }
        if(process.argv.includes("--reset-passwords")){
            const password = crypto.randomBytes(18).toString("base64url")
            existing.password = await bcryptjs.hash(password,10)
            await existing.save()
            return {
                user : existing,
                credential : { email : userDetails.email, password }
            }
        }
        return { user : existing, credential : null }
    }

    const password = crypto.randomBytes(18).toString("base64url")
    const passwordHash = await bcryptjs.hash(password,10)
    const user = await UserModel.create({
        name : userDetails.name,
        email : userDetails.email,
        password : passwordHash,
        mobile : userDetails.mobile,
        role : userDetails.role,
        status : "Active",
        verify_email : true,
        ...(userDetails.storeName ? {
            seller_application : {
                store_name : userDetails.storeName,
                description : "Seeded demo seller account",
                status : "APPROVED",
                reviewed_at : new Date(),
                reviewed_by : reviewingAdminId || null
            }
        } : {}),
        ...(userDetails.deliveryLocation ? { delivery_location : userDetails.deliveryLocation } : {})
    })

    return {
        user,
        credential : {
            email : userDetails.email,
            password
        }
    }
}

const ensureCategory = async(name)=>{
    const image = `https://placehold.co/600x400?text=${encodeURIComponent(name)}`
    return CategoryModel.findOneAndUpdate(
        { name },
        { $setOnInsert : { name, image } },
        { upsert : true, new : true, setDefaultsOnInsert : true }
    )
}

const ensureSubCategory = async(name,categoryId)=>{
    const image = `https://placehold.co/600x400?text=${encodeURIComponent(name)}`
    return SubCategoryModel.findOneAndUpdate(
        { name, category : categoryId },
        { $setOnInsert : { name, image, category : [categoryId] } },
        { upsert : true, new : true, setDefaultsOnInsert : true }
    )
}

const ensureProduct = async(item,sellerId,categoryId,subCategoryId)=>{
    const image = item.imageUrl
    const insertProduct = {
        name : item.name,
        image : [image],
        category : [categoryId],
        subCategory : [subCategoryId],
        unit : item.unit,
        stock : 50,
        price : item.price,
        discount : item.discount,
        description : `Demo listing for ${item.name.replace("DEMO - ","").toLowerCase()}.`,
        more_details : { Demo : "Sample product data" },
        publish : true,
        sellerId
    }
    let update = {
        $setOnInsert : insertProduct
    }
    if(process.argv.includes("--refresh-images")){
        const insertProductWithoutImage = Object.fromEntries(
            Object.entries(insertProduct).filter(([key]) => key !== "image")
        )
        update = {
            $set : { image : [image] },
            $setOnInsert : insertProductWithoutImage
        }
    }
    return ProductModel.findOneAndUpdate(
        { name : item.name, sellerId },
        update,
        { upsert : true, new : true, setDefaultsOnInsert : true }
    )
}

const statusHistoryFor = (status)=>{
    const histories = {
        UNASSIGNED : ["UNASSIGNED"],
        ASSIGNED : ["ASSIGNED"],
        PACKED : ["ASSIGNED","PACKED"],
        PICKED_UP : ["ASSIGNED","PACKED","PICKED_UP"],
        OUT_FOR_DELIVERY : ["ASSIGNED","PACKED","PICKED_UP","OUT_FOR_DELIVERY"],
        DELIVERED : ["ASSIGNED","PACKED","PICKED_UP","OUT_FOR_DELIVERY","DELIVERED"]
    }
    return (histories[status] || [status]).map(item=>({ status : item }))
}

const run = async()=>{
    if(!process.env.MONGODB_URI){
        throw new Error("MONGODB_URI is missing; check server/.env")
    }
    if(!process.env.DEMO_SEED_DATABASE){
        throw new Error("Set DEMO_SEED_DATABASE to the intended database name before seeding")
    }

    await mongoose.connect(process.env.MONGODB_URI)
    if(mongoose.connection.name !== process.env.DEMO_SEED_DATABASE){
        throw new Error(`Connected database "${mongoose.connection.name}" does not match DEMO_SEED_DATABASE`)
    }

    const admin = await UserModel.findOne({ role : "ADMIN" }).select("_id")
    const users = {}
    const credentials = []
    for(const userDetails of demoUsers){
        const result = await ensureDemoUser(userDetails,admin?._id)
        users[userDetails.key] = result.user
        if(result.credential){
            credentials.push({ role : userDetails.role, ...result.credential })
        }
    }

    const categories = new Map()
    const subCategories = new Map()
    const products = new Map()

    for(const item of catalog){
        let category = categories.get(item.category)
        if(!category){
            category = await ensureCategory(item.category)
            categories.set(item.category,category)
        }

        const subCategoryKey = `${item.category}:${item.subCategory}`
        let subCategory = subCategories.get(subCategoryKey)
        if(!subCategory){
            subCategory = await ensureSubCategory(item.subCategory,category._id)
            subCategories.set(subCategoryKey,subCategory)
        }

        const product = await ensureProduct(
            item,
            users[item.seller].id,
            category._id,
            subCategory._id
        )
        products.set(item.key,{ product, item })
    }

    let address = await AddressModel.findOne({
        userId : users.buyer._id,
        address_line : "DEMO - 101 Sample Road"
    })
    if(!address){
        address = await AddressModel.create({
            address_line : "DEMO - 101 Sample Road",
            city : "Jaipur",
            state : "Rajasthan",
            country : "India",
            pincode : "302001",
            mobile : users.buyer.mobile,
            status : true,
            userId : users.buyer._id,
            latitude : 26.9124,
            longitude : 75.7873
        })
    }
    await UserModel.updateOne(
        { _id : users.buyer._id },
        { $addToSet : { address_details : address._id } }
    )

    const agentId = users.driver._id
    const orderIds = []
    for(const seed of orderSeeds){
        const { product, item } = products.get(seed.product)
        const unitPrice = Math.max(0,item.price - Math.ceil(item.price * item.discount / 100))
        const total = unitPrice * seed.quantity
        const orderId = `DEMO-ORD-${seed.key}`
        const order = await OrderModel.findOneAndUpdate(
            { orderId },
            {
                $setOnInsert : {
                    userId : users.buyer._id,
                    orderId,
                    productId : product._id,
                    product_details : { name : product.name, image : product.image },
                    paymentId : seed.payment === "PAID" ? `DEMO-PAY-${seed.key}` : "",
                    payment_status : seed.payment,
                    delivery_address : address._id,
                    subTotalAmt : total,
                    totalAmt : total,
                    quantity : seed.quantity,
                    delivery_agent : seed.assigned ? agentId : null,
                    delivery_status : seed.status,
                    status_history : statusHistoryFor(seed.status)
                }
            },
            { upsert : true, new : true, setDefaultsOnInsert : true }
        )
        if(process.argv.includes("--refresh-images")){
            await OrderModel.updateOne(
                { _id : order._id },
                { $set : { "product_details.image" : product.image } }
            )
        }
        orderIds.push(order._id)
    }

    await UserModel.updateOne(
        { _id : users.buyer._id },
        { $addToSet : { orderHistory : { $each : orderIds } } }
    )

    console.log(JSON.stringify({
        database : mongoose.connection.name,
        sellers : 3,
        products : catalog.length,
        orders : orderSeeds.length,
        note : "Seed is additive and idempotent; existing records were not deleted.",
        newDemoLogins : credentials
    },null,2))
}

try {
    await run()
} catch (error) {
    console.error("Demo seed failed:",error.message)
    process.exitCode = 1
} finally {
    if(mongoose.connection.readyState){
        await mongoose.disconnect()
    }
}
