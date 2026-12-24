const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
    name: { type:String,required:true}, 
    description:{ type: String,required:true},
    price : { type: Number,required:true},
    category :{ type: String,required:true},
    stock:{ type:Number,required:true},
    imageUrls: { type: String, required: true },
    createdAt: { type: Date, required: true },
    ratings: { type: Number, required: true },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    sellerName: { type: String, default: '' },
    sellerRating: { type: Number, default: 0 },
    mrp: { type: Number, default: 0 },
    subcategory: { type: String, default: '' },
    leafCategory: { type: String, default: '' },
    sourceKey: { type: String, unique: true, sparse: true },
    status: { type: String, enum: ['pending', 'active', 'rejected'], default: 'active' },
    reviewNote: { type: String, default: '' }

});

// model
const Product = mongoose.model('Product',productSchema);

module.exports = Product;
