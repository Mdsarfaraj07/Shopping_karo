import mongoose from "mongoose";

const paymentItemSchema = new mongoose.Schema({
    productId : {
        type : mongoose.Schema.ObjectId,
        ref : "product",
        required : true
    },
    name : {
        type : String,
        required : true
    },
    image : {
        type : Array,
        default : []
    },
    quantity : {
        type : Number,
        required : true,
        min : 1
    },
    unit_amount : {
        type : Number,
        required : true,
        min : 0
    },
    line_amount : {
        type : Number,
        required : true,
        min : 0
    }
}, { _id : false })

const paymentSchema = new mongoose.Schema({
    userId : {
        type : mongoose.Schema.ObjectId,
        ref : "User",
        required : true,
        index : true
    },
    addressId : {
        type : mongoose.Schema.ObjectId,
        ref : "address",
        required : true
    },
    razorpay_order_id : {
        type : String,
        required : true,
        unique : true
    },
    razorpay_payment_id : {
        type : String,
        default : ""
    },
    amount : {
        type : Number,
        required : true,
        min : 1
    },
    currency : {
        type : String,
        default : "INR"
    },
    status : {
        type : String,
        enum : ["CREATED","PAID","FAILED"],
        default : "CREATED"
    },
    items : {
        type : [paymentItemSchema],
        required : true
    }
}, { timestamps : true })

const PaymentModel = mongoose.model("payment", paymentSchema)

export default PaymentModel
