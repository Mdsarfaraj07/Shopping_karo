import { Router } from 'express'
import auth from '../middleware/auth.js'
import { createProductController, deleteProductDetails, getProductByCategory, getProductByCategoryAndSubCategory, getProductController, getProductDetails, getSellerProductsController, searchProduct, updateProductDetails } from '../controllers/product.controller.js'
import requireRole from '../middleware/requireRole.js'

const productRouter = Router()

productRouter.post("/create",auth,requireRole("ADMIN","SELLER"),createProductController)
productRouter.post("/my-products",auth,requireRole("SELLER"),getSellerProductsController)
productRouter.post('/get',getProductController)
productRouter.post("/get-product-by-category",getProductByCategory)
productRouter.post('/get-pruduct-by-category-and-subcategory',getProductByCategoryAndSubCategory)
productRouter.post('/get-product-details',getProductDetails)

//update product
productRouter.put('/update-product-details',auth,requireRole("ADMIN","SELLER"),updateProductDetails)

//delete product
productRouter.delete('/delete-product',auth,requireRole("ADMIN","SELLER"),deleteProductDetails)

//search product 
productRouter.post('/search-product',searchProduct)

export default productRouter