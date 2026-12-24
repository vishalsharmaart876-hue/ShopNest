const express = require("express");
const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");  
const dotenv = require("dotenv");
const cors = require("cors");
dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended:true}));

app.get("/", (req, res) => {
    res.send("backend is running");
});

// endpoint of routes api
app.use("/api/auth",authRoutes);
app.use("/api/products", require("./routes/productRoutes"));
app.use("/api/orders", require("./routes/orderRoutes"));
app.use("/api/payment", require("./routes/paymentRoutes"));
app.use("/api/analytics", require("./routes/analyticRoutes"));

async function startServer() {
    await connectDB();
    const port = process.env.PORT || 5000;
    app.listen(port, () => {
        console.log(`Server is running on port ${port}`);
    });
}

startServer();

