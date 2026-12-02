import { useSelector } from 'react-redux'
import NoData from '../components/NoData'

const MyOrders = () => {
  const orders = useSelector(state => state.orders.order)

  console.log("order Items",orders)
  return (
    <div>
      <div className='bg-white shadow-md p-3 font-semibold'>
        <h1>Order</h1>
      </div>
        {
          !orders[0] && (
            <NoData/>
          )
        }
        {
          orders.map((order,index)=>{
            return(
              <div key={order._id+index+"order"} className='order rounded p-4 text-sm'>
                  <p>Order No : {order?.orderId}</p>
                  <div className='flex gap-3'>
                    <img
                      src={order.product_details.image[0]} 
                      className='w-14 h-14'
                    />  
                    <p className='font-medium'>{order.product_details.name}</p>
                  </div>
                  <p className='mt-2'>Quantity: {order.quantity || 1} · Total: ₹{Number(order.totalAmt || 0).toFixed(2)}</p>
                  <p className='mt-1 font-medium'>Delivery: {order.delivery_status?.replaceAll("_"," ") || "Processing"}</p>
                  {order.delivery_status === "UNASSIGNED" && <p className='text-slate-500'>We are arranging a delivery agent for your order.</p>}
                  {order.delivery_agent?.name && <p className='text-slate-500'>Delivery agent: {order.delivery_agent.name}</p>}
                  <p className='text-slate-500'>Payment: {order.payment_status || "Pending"}</p>
              </div>
            )
          })
        }
    </div>
  )
}

export default MyOrders
