const Razorpay = require('razorpay');
const crypto = require('crypto');
const Order = require('../model/order');
const Product = require('../model/Product');
const PaymentIntent = require('../model/paymentIntent');
const sendEmail = require('../utils/send_email');

const getRazorpay = () => {
    const razorpay = new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_KEY_SECRET
    });
    // Axios picks up the shell's HTTPS_PROXY setting here, which can reject
    // local Razorpay API calls even when a direct connection is available.
    razorpay.api.rq.defaults.proxy = false;
    return razorpay;
};

const createOrder = async (req, res) => {
    try {
        if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
            return res.status(500).json({ message: 'Razorpay credentials are not configured' });
        }

        const { products: requestedProducts, address } = req.body;
        if (!Array.isArray(requestedProducts) || requestedProducts.length === 0 || !address) {
            return res.status(400).json({ message: 'Products and shipping address are required' });
        }
        const requiredAddressFields = ['fullName', 'Street', 'city', 'postalCode', 'country'];
        if (requiredAddressFields.some((field) => !String(address[field] || '').trim())) {
            return res.status(400).json({ message: 'Complete shipping address is required' });
        }

        const products = [];
        for (const item of requestedProducts) {
            const quantity = Number(item?.quantity);
            if (!item?.product || !Number.isInteger(quantity) || quantity < 1) {
                return res.status(400).json({ message: 'Each product needs a valid product ID and quantity' });
            }

            const product = await Product.findById(item.product);
            if (!product) return res.status(404).json({ message: `Product not found: ${item.product}` });
            if (product.status && product.status !== 'active') {
                return res.status(404).json({ message: `Product is not available for purchase: ${product.name}` });
            }
            if (product.stock < quantity) {
                return res.status(400).json({ message: `Not enough stock for ${product.name}` });
            }

            products.push({ product: product._id, quantity, price: product.price });
        }

        const totalAmount = Number(products.reduce((sum, item) => sum + item.price * item.quantity, 0).toFixed(2));
        const razorpayOrder = await getRazorpay().orders.create({
            amount: Math.round(totalAmount * 100),
            currency: 'INR',
            receipt: crypto.randomBytes(10).toString('hex')
        });

        await PaymentIntent.create({
            user: req.user._id,
            razorpayOrderId: razorpayOrder.id,
            products,
            totalAmount,
            address
        });

        return res.status(201).json({
            id: razorpayOrder.id,
            amount: razorpayOrder.amount,
            currency: razorpayOrder.currency,
            keyId: process.env.RAZORPAY_KEY_ID
        });
    } catch (error) {
        if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid product ID' });
        console.error('Razorpay order creation failed:', {
            statusCode: error.statusCode || error.response?.status,
            code: error.error?.code || error.code || error.cause?.code,
            description: error.error?.description || error.message || 'No provider response'
        });
        const message = error.error?.description ||
            (['ECONNREFUSED', 'ENOTFOUND', 'ETIMEDOUT'].includes(error.code || error.cause?.code)
                ? 'Could not connect to Razorpay. Check the backend internet connection and retry.'
                : 'Unable to start payment');
        return res.status(500).json({ message });
    }
};

const verifyPayment = async (req, res) => {
    let claimedIntent;
    const reservedProducts = [];
    let orderCreated = false;

    try {
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
        if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
            return res.status(400).json({ message: 'Payment verification fields are required' });
        }
        if (!process.env.RAZORPAY_KEY_SECRET) {
            return res.status(500).json({ message: 'Razorpay credentials are not configured' });
        }

        const expectedSignature = crypto
            .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
            .update(`${razorpay_order_id}|${razorpay_payment_id}`)
            .digest();
        let receivedSignature;
        try {
            receivedSignature = Buffer.from(razorpay_signature, 'hex');
        } catch {
            return res.status(400).json({ message: 'Invalid payment signature' });
        }
        if (expectedSignature.length !== receivedSignature.length ||
            !crypto.timingSafeEqual(expectedSignature, receivedSignature)) {
            return res.status(400).json({ message: 'Invalid payment signature' });
        }

        const intent = await PaymentIntent.findOne({
            razorpayOrderId: razorpay_order_id,
            user: req.user._id,
            status: 'pending'
        });
        if (!intent) {
            return res.status(409).json({ message: 'Payment order not found, already used, or belongs to another user' });
        }

        const expectedPaise = Math.round(intent.totalAmount * 100);
        const razorpay = getRazorpay();
        let payment = await razorpay.payments.fetch(razorpay_payment_id);
        if (payment.order_id !== intent.razorpayOrderId || payment.amount !== expectedPaise || payment.currency !== 'INR') {
            return res.status(400).json({ message: 'Payment details do not match this checkout' });
        }
        if (payment.status === 'authorized') {
            await razorpay.payments.capture(razorpay_payment_id, expectedPaise, 'INR');
            payment = await razorpay.payments.fetch(razorpay_payment_id);
        }
        if (payment.status !== 'captured') {
            return res.status(400).json({ message: 'Payment has not been captured successfully' });
        }

        claimedIntent = await PaymentIntent.findOneAndUpdate(
            { _id: intent._id, status: 'pending' },
            { $set: { status: 'processing', paymentId: razorpay_payment_id } },
            { new: true }
        );
        if (!claimedIntent) return res.status(409).json({ message: 'This payment is already being processed' });

        for (const item of claimedIntent.products) {
            const product = await Product.findOneAndUpdate(
                { _id: item.product, stock: { $gte: item.quantity } },
                { $inc: { stock: -item.quantity } },
                { new: true }
            );
            if (!product) {
                for (const reserved of reservedProducts) {
                    await Product.updateOne({ _id: reserved.product }, { $inc: { stock: reserved.quantity } });
                }
                await PaymentIntent.updateOne({ _id: claimedIntent._id }, { $set: { status: 'pending' }, $unset: { paymentId: 1 } });
                claimedIntent = null;
                return res.status(409).json({ message: 'Stock changed during checkout. Payment was captured; contact support for a refund.' });
            }
            reservedProducts.push(item);
        }

        const order = await Order.create({
            user: claimedIntent.user,
            products: claimedIntent.products,
            totalAmount: claimedIntent.totalAmount,
            address: claimedIntent.address,
            paymentId: razorpay_payment_id
        });
        orderCreated = true;

        await PaymentIntent.updateOne(
            { _id: claimedIntent._id, status: 'processing' },
            { $set: { status: 'paid', orderId: order._id } }
        );

        const user = req.user;
        const address = claimedIntent.address;
        const message = `Dear ${user.name},\n\nYour order ${order._id} has been created.\nTotal amount: INR ${order.totalAmount}\nShipping address: ${address.fullName}, ${address.Street}, ${address.city}, ${address.postalCode}, ${address.country}`;
        await sendEmail(user.email, 'Order Created', message);

        return res.status(201).json({ message: 'Payment verified and order created', order });
    } catch (error) {
        if (!orderCreated) {
            for (const reserved of reservedProducts) {
                await Product.updateOne({ _id: reserved.product }, { $inc: { stock: reserved.quantity } }).catch(() => {});
            }
        }
        if (claimedIntent && !orderCreated) {
            await PaymentIntent.updateOne(
                { _id: claimedIntent._id, status: 'processing' },
                { $set: { status: 'pending' }, $unset: { paymentId: 1 } }
            ).catch(() => {});
        }
        if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid payment or product ID' });
        console.error('Payment verification failed:', error);
        return res.status(500).json({ message: 'Unable to verify payment and create order' });
    }
};

module.exports = { createOrder, verifyPayment };
