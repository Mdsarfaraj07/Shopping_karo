import { useState } from 'react'
import { useGlobalContext } from '../provider/GlobalProvider'
import { DisplayPriceInRupees } from '../utils/DisplayPriceInRupees'
import AddAddress from '../components/AddAddress'
import { useSelector } from 'react-redux'
import AxiosToastError from '../utils/AxiosToastError'
import Axios from '../utils/Axios'
import SummaryApi from '../common/SummaryApi'
import toast from 'react-hot-toast'
import { useNavigate } from 'react-router-dom'

const loadRazorpayCheckout = ()=>new Promise((resolve,reject)=>{
  if(window.Razorpay){
    resolve(true)
    return
  }

  const script = document.createElement('script')
  script.src = 'https://checkout.razorpay.com/v1/checkout.js'
  script.onload = ()=>resolve(true)
  script.onerror = ()=>reject(new Error('Unable to load Razorpay Checkout'))
  document.body.appendChild(script)
})

const CheckoutPage = () => {
  const { notDiscountTotalPrice, totalPrice, totalQty, fetchCartItem,fetchOrder } = useGlobalContext()
  const [openAddress, setOpenAddress] = useState(false)
  const addressList = useSelector(state => state.addresses.addressList)
  const activeAddressList = addressList.filter(address => address.status)
  const user = useSelector(state => state.user)
  const [selectAddress, setSelectAddress] = useState(0)
  const navigate = useNavigate()
  const [processing,setProcessing] = useState(false)

  const handleCashOnDelivery = async() => {
      const selectedAddress = activeAddressList[Number(selectAddress)]
      if(!selectedAddress?._id){
        toast.error("Choose a delivery address first")
        return
      }

      try {
          setProcessing(true)
          const response = await Axios({
            ...SummaryApi.CashOnDeliveryOrder,
            data : {
              addressId : selectedAddress._id
            }
          })

          const { data : responseData } = response

          if(responseData.success){
              toast.success(responseData.message)
              if(fetchCartItem){
                fetchCartItem()
              }
              if(fetchOrder){
                fetchOrder()
              }
              navigate('/success',{
                state : {
                  text : "Order"
                }
              })
          }

      } catch (error) {
        AxiosToastError(error)
      } finally {
        setProcessing(false)
      }
  }

  const handleOnlinePayment = async()=>{
    const selectedAddress = activeAddressList[Number(selectAddress)]
    if(!selectedAddress?._id){
      toast.error("Choose a delivery address first")
      return
    }

    let checkoutOpened = false
    try {
        setProcessing(true)
        await loadRazorpayCheckout()
        const response = await Axios({
            ...SummaryApi.createRazorpayOrder,
            data : {
              addressId : selectedAddress._id
            }
        })

        const order = response.data.data
        const checkout = new window.Razorpay({
          key : order.keyId,
          amount : order.amount,
          currency : order.currency,
          name : "Blinket",
          description : "Order payment",
          order_id : order.orderId,
          prefill : {
            name : user?.name || "",
            email : user?.email || "",
            contact : selectedAddress.mobile || ""
          },
          handler : async(paymentResponse)=>{
            try {
              const verification = await Axios({
                ...SummaryApi.verifyRazorpayPayment,
                data : paymentResponse
              })
              if(!verification.data.success){
                throw new Error(verification.data.message || "Payment verification failed")
              }

              toast.success("Payment verified and order placed")
              await Promise.all([fetchCartItem?.(),fetchOrder?.()])
              navigate('/success',{ state : { text : "Order" } })
            } catch (error) {
              AxiosToastError(error)
            } finally {
              setProcessing(false)
            }
          },
          modal : {
            ondismiss : ()=>setProcessing(false)
          },
          theme : {
            color : "#16a34a"
          }
        })

        checkout.on('payment.failed',(failure)=>{
          toast.error(failure.error?.description || "Payment failed. Please try again.")
          setProcessing(false)
        })
        checkout.open()
        checkoutOpened = true
    } catch (error) {
        AxiosToastError(error)
    } finally {
        if(!checkoutOpened){
          setProcessing(false)
        }
    }
  }
  return (
    <section className='bg-blue-50'>
      <div className='container mx-auto p-4 flex flex-col lg:flex-row w-full gap-5 justify-between'>
        <div className='w-full'>
          {/***address***/}
          <h3 className='text-lg font-semibold'>Choose your address</h3>
          <div className='bg-white p-2 grid gap-4'>
            {
              activeAddressList.map((address, index) => {
                return (
                  <label key={address._id} htmlFor={"address" + index}>
                    <div className='border rounded p-3 flex gap-3 hover:bg-blue-50'>
                      <div>
                        <input id={"address" + index} type='radio' value={index} onChange={(e) => setSelectAddress(e.target.value)} name='address' />
                      </div>
                      <div>
                        <p>{address.address_line}</p>
                        <p>{address.city}</p>
                        <p>{address.state}</p>
                        <p>{address.country} - {address.pincode}</p>
                        <p>{address.mobile}</p>
                      </div>
                    </div>
                  </label>
                )
              })
            }
            <div onClick={() => setOpenAddress(true)} className='h-16 bg-blue-50 border-2 border-dashed flex justify-center items-center cursor-pointer'>
              Add address
            </div>
          </div>



        </div>

        <div className='w-full max-w-md bg-white py-4 px-2'>
          {/**summary**/}
          <h3 className='text-lg font-semibold'>Summary</h3>
          <div className='bg-white p-4'>
            <h3 className='font-semibold'>Bill details</h3>
            <div className='flex gap-4 justify-between ml-1'>
              <p>Items total</p>
              <p className='flex items-center gap-2'><span className='line-through text-neutral-400'>{DisplayPriceInRupees(notDiscountTotalPrice)}</span><span>{DisplayPriceInRupees(totalPrice)}</span></p>
            </div>
            <div className='flex gap-4 justify-between ml-1'>
              <p>Quntity total</p>
              <p className='flex items-center gap-2'>{totalQty} item</p>
            </div>
            <div className='flex gap-4 justify-between ml-1'>
              <p>Delivery Charge</p>
              <p className='flex items-center gap-2'>Free</p>
            </div>
            <div className='font-semibold flex items-center justify-between gap-4'>
              <p >Grand total</p>
              <p>{DisplayPriceInRupees(totalPrice)}</p>
            </div>
          </div>
          <div className='w-full flex flex-col gap-4'>
            <button disabled={processing} className='py-2 px-4 bg-green-600 hover:bg-green-700 rounded text-white font-semibold disabled:opacity-50' onClick={handleOnlinePayment}>Pay with Razorpay</button>

            <button disabled={processing} className='py-2 px-4 border-2 border-green-600 font-semibold text-green-600 hover:bg-green-600 hover:text-white disabled:opacity-50' onClick={handleCashOnDelivery}>Cash on Delivery</button>
          </div>
        </div>
      </div>


      {
        openAddress && (
          <AddAddress close={() => setOpenAddress(false)} />
        )
      }
    </section>
  )
}

export default CheckoutPage
