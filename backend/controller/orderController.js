const Order = require("../model/order");

const myorders = async (req, res) => {
    try {
        const orders = await Order.find({ user: req.user._id }).populate('products.product', 'name imageUrls');
        return res.status(200).json(orders);
    } catch (error) {
        return res.status(500).json({ message: "Error fetching orders", error });
    }
};

const getOrders = async (req, res) => {
    try {
        const orders = await Order.find({}).populate('products.product', 'name imageUrls');
        return res.status(200).json(orders);
    } catch (error) {
        return res.status(500).json({ message: "Error fetching orders", error });
    }
};

const updateOrderStatus = async (req, res) => {
    try {
        const { status } = req.body;
        if (!['pending', 'shipped', 'delivered'].includes(status)) {
            return res.status(400).json({ message: "Status must be pending, shipped, or delivered" });
        }
        const order = await Order.findById (req.params.id);

        if (!order) {
            return res.status(404).json({ message: "Order not found" });
        }

        order.status = status;
        await order.save();

        return res.status(200).json({ message: "Order status updated", order });
    } catch (error) {
        if (error.name === "CastError") {
            return res.status(400).json({ message: "Invalid order ID" });
        }
        return res.status(500).json({ message: "Error updating order status", error });
    }
};

module.exports = {
    myorders,
    getOrders,
    updateOrderStatus
};
