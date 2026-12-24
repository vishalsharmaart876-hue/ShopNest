const mongoose = require('mongoose');

const paymentIntentSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    razorpayOrderId: { type: String, required: true, unique: true },
    products: [{
        product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
        quantity: { type: Number, required: true, min: 1 },
        price: { type: Number, required: true, min: 0 }
    }],
    totalAmount: { type: Number, required: true, min: 0 },
    address: {
        fullName: { type: String, required: true },
        Street: { type: String, required: true },
        city: { type: String, required: true },
        postalCode: { type: String, required: true },
        country: { type: String, required: true }
    },
    status: { type: String, enum: ['pending', 'processing', 'paid'], default: 'pending' },
    paymentId: String,
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'order' }
}, { timestamps: true });

module.exports = mongoose.model('PaymentIntent', paymentIntentSchema);
