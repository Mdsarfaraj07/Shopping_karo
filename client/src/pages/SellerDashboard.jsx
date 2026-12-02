import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import Axios from "../utils/Axios"
import AxiosToastError from "../utils/AxiosToastError"
import SummaryApi from "../common/SummaryApi"

const SellerDashboard = ()=>{
  const [dashboard,setDashboard] = useState({ productCount : 0, orderCount : 0, orders : [] })
  const [loading,setLoading] = useState(true)

  const loadDashboard = async()=>{
    try {
      const response = await Axios(SummaryApi.sellerDashboard)
      if(response.data.success){
        setDashboard(response.data.data)
      }
    } catch (error) {
      AxiosToastError(error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(()=>{ loadDashboard() },[])

  return (
    <section className="m-4 grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded bg-white p-5 shadow-sm">
        <div>
          <h1 className="text-xl font-semibold">Seller dashboard</h1>
          <p className="text-sm text-slate-500">Manage your catalog and review orders containing your products.</p>
        </div>
        <div className="flex gap-2">
          <Link to="/dashboard/upload-product" className="rounded bg-green-600 px-3 py-2 text-white">Add product</Link>
          <Link to="/dashboard/product" className="rounded border px-3 py-2">Manage products</Link>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded bg-white p-5 shadow-sm"><p className="text-slate-500">My products</p><p className="mt-1 text-2xl font-semibold">{dashboard.productCount}</p></div>
        <div className="rounded bg-white p-5 shadow-sm"><p className="text-slate-500">Product order lines</p><p className="mt-1 text-2xl font-semibold">{dashboard.orderCount}</p></div>
      </div>

      <div className="rounded bg-white p-5 shadow-sm">
        <h2 className="font-semibold">Recent orders</h2>
        {loading ? <p className="py-4 text-slate-500">Loading...</p> : dashboard.orders.length ? (
          <div className="mt-3 grid gap-3">
            {dashboard.orders.map(order=>(
              <article key={order._id} className="flex flex-wrap items-center justify-between gap-3 border-t py-3 text-sm">
                <div>
                  <p className="font-medium">{order.product_details?.name} × {order.quantity}</p>
                  <p className="text-slate-500">Order {order.orderId} · {order.userId?.name || "Customer"}</p>
                </div>
                <div className="text-right">
                  <p>{order.delivery_status?.replaceAll("_"," ")}</p>
                  <p className="text-slate-500">₹{Number(order.totalAmt || 0).toFixed(2)}</p>
                </div>
              </article>
            ))}
          </div>
        ) : <p className="py-4 text-slate-500">No orders for your products yet.</p>}
      </div>
    </section>
  )
}

export default SellerDashboard
