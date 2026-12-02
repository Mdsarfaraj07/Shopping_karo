# BlinkIt-Clone-Full-Stack-Ecommerce
BlinkIt-Clone-Full-Stack-Ecommerce

![Alt text](Thumnails.png?raw=true "Title")

Build a complete e-commerce platform that looks like Blinkit using the MERN stack! In this project, we will create an online shopping site with key features, including product uploads, an admin panel, and management for categories and subcategories. We will use access and refresh tokens to establish secure user authentication. You will also learn how to set up password recovery, OTP-based email verification, and secure authentication processes. This project is a great way to improve your skills in MongoDB, Express, React, and Node.js.

# Demo
![Alt text](Demo%201.gif?raw=true "demo1")
![Alt text](Demo%202.gif?raw=true "demo2")

# Assets File
Google Drive : https://drive.google.com/drive/folders/1llzO3ts3NJKrQ0A2XWZYaO-T0Qnyq6yO?usp=sharing

 <a href="https://www.linkedin.com/in/itsamitprajapati" target="_blank">
  <img src="https://img.shields.io/badge/LinkedIn-0077B5?style=for-the-badge&logo=linkedin&logoColor=white" alt="amit prajapati"/>
 </a>

 Youtube : Dynamic Coding with Amit

## Local marketplace setup

- Set `MONGODB_URI`, `FRONTEND_URL`, and the access/refresh token secrets in `server/.env`.
- Add Razorpay test credentials as `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in `server/.env`. Use test keys until checkout verification is complete.
- Set `VITE_API_URL=http://localhost:8080` in `client/.env`.
- Admins approve seller applications and promote registered accounts to logistics agents. Customers and logistics agents can save coordinates from their dashboards/address forms; nearest-driver assignment uses those saved coordinates and does not send addresses to an external geocoder.
- To bootstrap the first admin, register a normal app account, then set that account's `role` to `ADMIN` in the `users` collection in MongoDB Atlas Data Explorer. Admin role changes are intentionally not exposed through public signup.
- To add non-destructive demo sellers, products, buyer, delivery agent, and sample orders, run `$env:DEMO_SEED_DATABASE="test"; npm run seed:demo` from `server` in PowerShell. The script refuses to run unless the connected database matches that explicit name and prints randomly generated passwords only for newly created demo accounts. Run `npm run seed:demo:reset` to rotate and print credentials for existing demo accounts.
- To refresh the images on demo products, run `$env:DEMO_SEED_DATABASE="test"; npm run seed:demo:images` from `server` in PowerShell.
- Start the API with `npm run dev` from `server`, and the frontend with `npm run dev` from `client`.