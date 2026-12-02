import { useState } from "react"
import { Link } from "react-router-dom"
import { useSelector } from "react-redux"
import Axios from "../utils/Axios"
import AxiosToastError from "../utils/AxiosToastError"
import SummaryApi from "../common/SummaryApi"
import toast from "react-hot-toast"

const SellerApplication = ()=>{
  const user = useSelector(state => state.user)
  const [storeName,setStoreName] = useState(user.seller_application?.store_name || "")
  const [description,setDescription] = useState(user.seller_application?.description || "")
  const [status,setStatus] = useState(user.seller_application?.status || "NONE")
  const [submitting,setSubmitting] = useState(false)

  const submitApplication = async(event)=>{
    event.preventDefault()
    setSubmitting(true)
    try {
      const response = await Axios({
        ...SummaryApi.applySeller,
        data : { store_name : storeName, description }
      })
      if(response.data.success){
        setStatus("PENDING")
        toast.success(response.data.message)
      }
    } catch (error) {
      AxiosToastError(error)
    } finally {
      setSubmitting(false)
    }
  }

  if(!user._id){
    return <div className="m-4 rounded bg-white p-6">Sign in to apply to become a seller.</div>
  }

  if(user.role === "SELLER"){
    return <div className="m-4 rounded bg-white p-6">Your seller account is approved. <Link className="text-primary-200 underline" to="/dashboard/seller">Open seller dashboard</Link>.</div>
  }

  return (
    <section className="m-4 rounded bg-white p-5 shadow-sm">
      <h1 className="text-xl font-semibold">Seller application</h1>
      {status === "PENDING" ? (
        <p className="mt-4 rounded bg-amber-50 p-4 text-amber-800">Your application is awaiting admin review.</p>
      ) : (
        <>
          {status === "REJECTED" && <p className="mt-3 text-red-700">Your previous application was not approved. You may update the details and apply again.</p>}
          <form onSubmit={submitApplication} className="mt-4 grid gap-4">
            <label className="grid gap-1">
              Store name
              <input required maxLength={100} value={storeName} onChange={event=>setStoreName(event.target.value)} className="rounded border bg-blue-50 p-2"/>
            </label>
            <label className="grid gap-1">
              Store description
              <textarea required maxLength={1000} rows={4} value={description} onChange={event=>setDescription(event.target.value)} className="rounded border bg-blue-50 p-2"/>
            </label>
            <button disabled={submitting} className="w-fit rounded bg-green-600 px-4 py-2 font-semibold text-white disabled:opacity-50">
              {submitting ? "Submitting..." : "Submit for approval"}
            </button>
          </form>
        </>
      )}
    </section>
  )
}

export default SellerApplication
