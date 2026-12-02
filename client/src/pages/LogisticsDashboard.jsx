import { useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { useSelector } from "react-redux"
import Axios from "../utils/Axios"
import AxiosToastError from "../utils/AxiosToastError"
import SummaryApi from "../common/SummaryApi"
import CoordinateFields from "../components/CoordinateFields"
import toast from "react-hot-toast"

const nextDeliveryStatus = {
  ASSIGNED : "PICKED_UP",
  PACKED : "PICKED_UP",
  PICKED_UP : "OUT_FOR_DELIVERY",
  OUT_FOR_DELIVERY : "DELIVERED"
}

const LogisticsDashboard = ()=>{
  const user = useSelector(state => state.user)
  const [deliveries,setDeliveries] = useState([])
  const [loading,setLoading] = useState(true)
  const [savingLocation,setSavingLocation] = useState(false)
  const { register,handleSubmit,setValue,reset } = useForm({
    defaultValues : {
      latitude : user.delivery_location?.latitude ?? "",
      longitude : user.delivery_location?.longitude ?? ""
    }
  })

  useEffect(()=>{
    reset({
      latitude : user.delivery_location?.latitude ?? "",
      longitude : user.delivery_location?.longitude ?? ""
    })
  },[user.delivery_location,reset])

  const loadDeliveries = async()=>{
    try {
      const response = await Axios(SummaryApi.logisticsDeliveries)
      if(response.data.success){
        setDeliveries(response.data.data)
      }
    } catch (error) {
      AxiosToastError(error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(()=>{ loadDeliveries() },[])

  const saveLocation = async(data)=>{
    setSavingLocation(true)
    try {
      const response = await Axios({
        ...SummaryApi.logisticsLocation,
        data
      })
      if(response.data.success){
        toast.success(response.data.message)
      }
    } catch (error) {
      AxiosToastError(error)
    } finally {
      setSavingLocation(false)
    }
  }

  const updateStatus = async(order,status)=>{
    try {
      const response = await Axios({
        ...SummaryApi.logisticsUpdateStatus,
        url : `${SummaryApi.logisticsUpdateStatus.url}/${order._id}/status`,
        data : { status }
      })
      if(response.data.success){
        toast.success(response.data.message)
        await loadDeliveries()
      }
    } catch (error) {
      AxiosToastError(error)
    }
  }

  return (
    <section className="m-4 grid gap-5">
      <div className="rounded bg-white p-5 shadow-sm">
        <h1 className="text-xl font-semibold">Logistics dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">Save your current working location so new orders can be assigned to the nearest agent. Update it when you move.</p>
        <form onSubmit={handleSubmit(saveLocation)} className="mt-4 grid gap-3">
          <CoordinateFields register={register} setValue={setValue}/>
          <button disabled={savingLocation} className="w-fit rounded bg-green-600 px-4 py-2 text-white disabled:opacity-50">
            {savingLocation ? "Saving..." : "Save working location"}
          </button>
        </form>
      </div>

      <div className="rounded bg-white p-5 shadow-sm">
        <h2 className="font-semibold">Assigned deliveries</h2>
        {loading ? <p className="py-4 text-slate-500">Loading...</p> : deliveries.length ? (
          <div className="mt-3 grid gap-4">
            {deliveries.map(order=>{
              const nextStatus = nextDeliveryStatus[order.delivery_status]
              const address = order.delivery_address
              return (
                <article key={order._id} className="rounded border p-4">
                  <div className="flex flex-wrap justify-between gap-3">
                    <div>
                      <p className="font-medium">{order.product_details?.name} × {order.quantity}</p>
                      <p className="text-sm text-slate-500">Order {order.orderId} · {order.userId?.name || "Customer"}</p>
                    </div>
                    <span className="h-fit rounded bg-blue-50 px-2 py-1 text-sm">{order.delivery_status?.replaceAll("_"," ")}</span>
                  </div>
                  <p className="mt-3 text-sm">{address?.address_line}, {address?.city}, {address?.state} {address?.pincode}</p>
                  <p className="text-sm text-slate-500">Customer phone: {address?.mobile || order.userId?.mobile || "Not provided"}</p>
                  {nextStatus && (
                    <button onClick={()=>updateStatus(order,nextStatus)} className="mt-3 rounded bg-green-600 px-3 py-2 text-sm text-white">
                      Mark {nextStatus.replaceAll("_"," ").toLowerCase()}
                    </button>
                  )}
                </article>
              )
            })}
          </div>
        ) : <p className="py-4 text-slate-500">No deliveries are assigned to you.</p>}
      </div>
    </section>
  )
}

export default LogisticsDashboard
