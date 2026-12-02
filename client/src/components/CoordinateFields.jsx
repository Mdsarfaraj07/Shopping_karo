import { useState } from "react"
import toast from "react-hot-toast"

const CoordinateFields = ({ register,setValue })=>{
  const [locating,setLocating] = useState(false)

  const useCurrentLocation = ()=>{
    if(!navigator.geolocation){
      toast.error("Location is unavailable in this browser")
      return
    }

    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      ({ coords })=>{
        setValue("latitude",Number(coords.latitude.toFixed(6)),{ shouldValidate : true })
        setValue("longitude",Number(coords.longitude.toFixed(6)),{ shouldValidate : true })
        setLocating(false)
      },
      ()=>{
        setLocating(false)
        toast.error("Could not get your location; enter coordinates manually")
      },
      { enableHighAccuracy : true, timeout : 10000, maximumAge : 60000 }
    )
  }

  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-between gap-2">
        <p className="font-medium">Location coordinates (for nearest delivery assignment)</p>
        <button type="button" onClick={useCurrentLocation} disabled={locating} className="text-sm text-primary-200 underline disabled:opacity-50">
          {locating ? "Getting location..." : "Use current location"}
        </button>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <label className="grid gap-1 text-sm">
          Latitude
          <input type="number" step="any" min="-90" max="90" className="border bg-blue-50 p-2 rounded" {...register("latitude")} />
        </label>
        <label className="grid gap-1 text-sm">
          Longitude
          <input type="number" step="any" min="-180" max="180" className="border bg-blue-50 p-2 rounded" {...register("longitude")} />
        </label>
      </div>
      <p className="text-xs text-slate-500">Coordinates are stored with your address and used for distance-based driver assignment.</p>
    </div>
  )
}

export default CoordinateFields
