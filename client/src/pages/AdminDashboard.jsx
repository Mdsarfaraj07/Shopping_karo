import { useEffect, useState } from "react"
import Axios from "../utils/Axios"
import AxiosToastError from "../utils/AxiosToastError"
import SummaryApi from "../common/SummaryApi"
import toast from "react-hot-toast"

const currency = amount=>new Intl.NumberFormat("en-IN",{
  style : "currency",
  currency : "INR",
  maximumFractionDigits : 2
}).format(Number(amount) || 0)

const AdminDashboard = ()=>{
  const [overview,setOverview] = useState(null)
  const [applications,setApplications] = useState([])
  const [staff,setStaff] = useState([])
  const [orders,setOrders] = useState([])
  const [loading,setLoading] = useState(true)

  const loadDashboard = async()=>{
    try {
      const [overviewResponse,applicationResponse,staffResponse,ordersResponse] = await Promise.all([
        Axios(SummaryApi.adminOverview),
        Axios(SummaryApi.adminSellerApplications),
        Axios(SummaryApi.adminStaff),
        Axios(SummaryApi.adminOrders)
      ])
      setOverview(overviewResponse.data.data)
      setApplications(applicationResponse.data.data)
      setStaff(staffResponse.data.data)
      setOrders(ordersResponse.data.data)
    } catch (error) {
      AxiosToastError(error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(()=>{ loadDashboard() },[])

  const reviewApplication = async(userId,decision)=>{
    try {
      const response = await Axios({
        ...SummaryApi.adminReviewSeller,
        url : `${SummaryApi.adminReviewSeller.url}/${userId}`,
        data : { decision }
      })
      if(response.data.success){
        toast.success(response.data.message)
        await loadDashboard()
      }
    } catch (error) {
      AxiosToastError(error)
    }
  }

  const updateStaffRole = async(user,enabled)=>{
    try {
      const response = await Axios({
        ...SummaryApi.adminUpdateStaff,
        url : `${SummaryApi.adminUpdateStaff.url}/${user._id}/logistics`,
        data : { enabled }
      })
      if(response.data.success){
        toast.success(response.data.message)
        await loadDashboard()
      }
    } catch (error) {
      AxiosToastError(error)
    }
  }

  const assignNearest = async(order)=>{
    try {
      const response = await Axios({
        ...SummaryApi.adminAssignNearestAgent,
        url : `${SummaryApi.adminAssignNearestAgent.url}/${order._id}/assign-nearest`
      })
      if(response.data.success){
        toast.success(response.data.message)
        await loadDashboard()
      }
    } catch (error) {
      AxiosToastError(error)
    }
  }

  const updateOrderStatus = async(order,status)=>{
    try {
      const response = await Axios({
        ...SummaryApi.adminUpdateOrderStatus,
        url : `${SummaryApi.adminUpdateOrderStatus.url}/${order._id}/status`,
        data : { status }
      })
      if(response.data.success){
        toast.success(response.data.message)
        await loadDashboard()
      }
    } catch (error) {
      AxiosToastError(error)
    }
  }

  const stats = overview ? [
    ["Customers and staff",overview.users],
    ["Products",overview.products],
    ["Order items",overview.orders],
    ["Pending sellers",overview.pendingSellers],
    ["Unassigned deliveries",overview.unassignedOrders],
    ["Order total",currency(overview.revenue)]
  ] : []

  return (
    <section className="m-4 grid gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded bg-white p-5 shadow-sm">
        <div>
          <h1 className="text-xl font-semibold">Admin dashboard</h1>
          <p className="text-sm text-slate-500">Marketplace operations, seller approvals, orders and delivery staff.</p>
        </div>
        <button onClick={loadDashboard} className="rounded border px-3 py-2">Refresh</button>
      </header>

      {loading && <p className="text-slate-500">Loading dashboard...</p>}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map(([label,value])=>(
          <article key={label} className="rounded bg-white p-4 shadow-sm">
            <p className="text-sm text-slate-500">{label}</p>
            <p className="mt-1 text-2xl font-semibold">{value}</p>
          </article>
        ))}
      </div>

      <section className="rounded bg-white p-5 shadow-sm">
        <h2 className="font-semibold">Seller applications</h2>
        {applications.length ? <div className="mt-3 grid gap-3">
          {applications.map(user=>(
            <article key={user._id} className="flex flex-wrap items-center justify-between gap-3 border-t py-3">
              <div>
                <p className="font-medium">{user.seller_application.store_name}</p>
                <p className="text-sm text-slate-500">{user.name} · {user.email}</p>
                <p className="mt-1 text-sm">{user.seller_application.description}</p>
              </div>
              <div className="flex gap-2">
                <button onClick={()=>reviewApplication(user._id,"APPROVE")} className="rounded bg-green-600 px-3 py-2 text-sm text-white">Approve</button>
                <button onClick={()=>reviewApplication(user._id,"REJECT")} className="rounded border border-red-300 px-3 py-2 text-sm text-red-700">Reject</button>
              </div>
            </article>
          ))}
        </div> : <p className="mt-3 text-sm text-slate-500">No pending applications.</p>}
      </section>

      <section className="rounded bg-white p-5 shadow-sm">
        <h2 className="font-semibold">Logistics staff</h2>
        <p className="mt-1 text-sm text-slate-500">Promote an existing customer account. Agents set their work coordinates in their dashboard.</p>
        <div className="mt-3 grid gap-2">
          {staff.map(user=>(
            <article key={user._id} className="flex flex-wrap items-center justify-between gap-3 border-t py-3 text-sm">
              <div>
                <p className="font-medium">{user.name} · {user.email}</p>
                <p className="text-slate-500">
                  {user.role === "LOGISTICS"
                    ? user.delivery_location?.latitude != null && user.delivery_location?.longitude != null
                      ? `Location saved: ${user.delivery_location.latitude}, ${user.delivery_location.longitude}`
                      : "Location not set"
                    : "Customer account"}
                </p>
              </div>
              <button onClick={()=>updateStaffRole(user,user.role !== "LOGISTICS")} className="rounded border px-3 py-2">
                {user.role === "LOGISTICS" ? "Remove logistics role" : "Make logistics agent"}
              </button>
            </article>
          ))}
          {!staff.length && <p className="py-2 text-sm text-slate-500">No eligible accounts yet. Users must register first.</p>}
        </div>
      </section>

      <section className="rounded bg-white p-5 shadow-sm">
        <h2 className="font-semibold">Recent order items</h2>
        <div className="mt-3 grid gap-3">
          {orders.map(order=>(
            <article key={order._id} className="flex flex-wrap items-center justify-between gap-3 border-t py-3 text-sm">
              <div>
                <p className="font-medium">{order.product_details?.name} × {order.quantity}</p>
                <p className="text-slate-500">{order.userId?.name || "Customer"} · {order.orderId} · {currency(order.totalAmt)}</p>
                <p className="text-slate-500">{order.delivery_address?.city || "Address unavailable"} · {order.delivery_status?.replaceAll("_"," ")}</p>
                {order.delivery_agent?.name && <p className="text-slate-500">Agent: {order.delivery_agent.name}</p>}
              </div>
              <div className="flex flex-wrap gap-2">
                {order.delivery_status === "UNASSIGNED" && (
                  <button onClick={()=>assignNearest(order)} className="rounded bg-blue-600 px-3 py-2 text-white">Assign nearest</button>
                )}
                {order.delivery_status === "ASSIGNED" && (
                  <button onClick={()=>updateOrderStatus(order,"PACKED")} className="rounded border px-3 py-2">Mark packed</button>
                )}
                {!["DELIVERED","CANCELLED"].includes(order.delivery_status) && (
                  <button onClick={()=>updateOrderStatus(order,"CANCELLED")} className="rounded border border-red-300 px-3 py-2 text-red-700">Cancel</button>
                )}
              </div>
            </article>
          ))}
          {!orders.length && <p className="py-2 text-sm text-slate-500">No orders yet.</p>}
        </div>
      </section>
    </section>
  )
}

export default AdminDashboard
