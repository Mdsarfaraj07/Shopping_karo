import mongoose from "mongoose";

const orderSchema = new mongoose.Schema({
    userId : {
        type : mongoose.Schema.ObjectId,
        ref : 'User'
    },
    orderId : {
        type : String,
        required : [true, "Provide orderId"],
        unique : true
    },
    productId : {
        type : mongoose.Schema.ObjectId,
        ref : "product"
    },
    product_details : {
        name : String,
        image : Array,
    },
    paymentId : {
        type : String,
        default : ""
    },
    payment_status : {
        type : String,
        default : ""
    },
    delivery_address : {
        type : mongoose.Schema.ObjectId,
        ref : 'address'
    },
    subTotalAmt : {
        type : Number,
        default : 0
    },
    totalAmt : {
        type : Number,
        default : 0
    },
    quantity : {
        type : Number,
        default : 1,
        min : 1
    },
    invoice_receipt : {
        type : String,
        default : ""
    },
    delivery_agent : {
        type : mongoose.Schema.ObjectId,
        ref : "User",
        default : null
    },
    delivery_status : {
        type : String,
        enum : ["UNASSIGNED","ASSIGNED","PACKED","PICKED_UP","OUT_FOR_DELIVERY","DELIVERED","CANCELLED"],
        default : "UNASSIGNED"
    },
    status_history : [{
        status : {
            type : String,
            enum : ["UNASSIGNED","ASSIGNED","PACKED","PICKED_UP","OUT_FOR_DELIVERY","DELIVERED","CANCELLED"]
        },
        changed_by : {
            type : mongoose.Schema.ObjectId,
            ref : "User",
            default : null
        },
        changed_at : {
            type : Date,
            default : Date.now
        }
    }]
},{
    timestamps : true
})

const OrderModel = mongoose.model('order',orderSchema)

export default OrderModel