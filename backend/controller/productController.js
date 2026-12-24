const Product = require('../model/Product');
const cloudinary = require('../config/cloudinary');

const productUploadErrorMessage = (error) => {
    const detail = String(error?.error?.message || error?.message || '');
    if (/invalid signature|api_secret mismatch/i.test(detail)) {
        return 'Cloudinary API key and API secret do not match. Update the matching CLOUDINARY_API_SECRET in backend/.env, then restart the backend.';
    }
    return detail || 'Unable to upload product image';
};

const publicFilter = { $or: [{ status: 'active' }, { status: { $exists: false } }] };

const getProducts = async (req, res) => {
    try {
        const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
        const limit = Math.min(60, Math.max(1, Number.parseInt(req.query.limit, 10) || 24));
        const conditions = [publicFilter];
        const category = String(req.query.category || '').trim();
        const searchTerms = String(req.query.search || '').toLowerCase().match(/[a-z0-9]+/g) || [];

        if (req.query.sale === 'true') conditions.push({ $expr: { $gt: ['$mrp', '$price'] } });

        if (category && category !== 'All') {
            conditions.push({ $or: [{ category }, { subcategory: category }, { leafCategory: category }] });
        }

        for (const term of searchTerms) {
            if (['for', 'and', 'the', 'with'].includes(term)) continue;
            if (['clothes', 'clothing', 'apparel', 'garment', 'garments', 'fashion'].includes(term)) {
                conditions.push({ $or: [{ category: /wear|clothing|apparel/i }, { subcategory: /wear|clothing|apparel/i }] });
                continue;
            }
            const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const expression = new RegExp(escaped, 'i');
            conditions.push({ $or: [
                { name: expression }, { description: expression }, { category: expression },
                { subcategory: expression }, { leafCategory: expression }
            ] });
        }

        const filter = { $and: conditions };
        const sortOptions = {
            'price-low': { price: 1, createdAt: -1 },
            'price-high': { price: -1, createdAt: -1 },
            'top-rated': { ratings: -1, createdAt: -1 },
            newest: { createdAt: -1 },
            featured: { ratings: -1, createdAt: -1 }
        };
        const [items, total, categories] = await Promise.all([
            Product.find(filter).sort(sortOptions[req.query.sort] || sortOptions.featured).skip((page - 1) * limit).limit(limit),
            Product.countDocuments(filter),
            Product.distinct('category', publicFilter)
        ]);
        return res.status(200).json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)), categories: categories.filter(Boolean).sort() });
    } catch (error) {
        console.error('Product catalog request failed:', error.message);
        return res.status(500).json({ message: 'Unable to fetch products' });
    }
};

const getProductById = async (req, res) => {
    try {
        const product = await Product.findOne({ _id: req.params.id, ...publicFilter });
        if (!product) return res.status(404).json({ message: 'Product not found' });
        return res.status(200).json(product);
    } catch (error) {
        return res.status(400).json({ message: 'Invalid product ID' });
    }
};

const getMyProducts = async (req, res) => {
    try {
        const filter = req.user.role === 'admin' ? {} : { seller: req.user._id };
        const products = await Product.find(filter).sort({ createdAt: -1 });
        return res.status(200).json(products);
    } catch (error) {
        return res.status(500).json({ message: 'Unable to fetch your listings' });
    }
};

const getAllProductsForAdmin = async (req, res) => {
    try {
        const products = await Product.find({ status: 'pending' }).populate('seller', 'name email').sort({ createdAt: -1 });
        return res.status(200).json(products);
    } catch (error) {
        return res.status(500).json({ message: 'Unable to fetch product listings' });
    }
};

const getSimilarProducts = async (req, res) => {
    try {
        const product = await Product.findOne({ _id: req.params.id, ...publicFilter });
        if (!product) return res.status(404).json({ message: 'Product not found' });

        const similarity = product.leafCategory
            ? { leafCategory: product.leafCategory }
            : product.subcategory
                ? { subcategory: product.subcategory }
                : { category: product.category };
        const priceBand = { price: { $gte: product.price * 0.5, $lte: product.price * 1.5 } };
        let items = await Product.find({ $and: [publicFilter, { _id: { $ne: product._id } }, similarity, priceBand] })
            .sort({ ratings: -1, createdAt: -1 }).limit(8);
        if (items.length < 4) {
            items = await Product.find({ $and: [publicFilter, { _id: { $ne: product._id } }, similarity] })
                .sort({ ratings: -1, createdAt: -1 }).limit(8);
        }
        return res.status(200).json(items);
    } catch (error) {
        return res.status(400).json({ message: 'Unable to find similar products' });
    }
};

const createProduct = async (req, res) => {
    try {
        const { name, description, price, category, stock } = req.body;
        if (!req.file) return res.status(400).json({ message: 'Product image is required (form field: image)' });

        const result = await cloudinary.uploader.upload(req.file.path);
        const product = await Product.create({
            name, description, price, category, stock,
            imageUrls: result.secure_url,
            createdAt: new Date(),
            ratings: 0,
            seller: req.user.role === 'seller' ? req.user._id : undefined,
            status: req.user.role === 'seller' ? 'pending' : 'active'
        });

        return res.status(201).json(product);
    } catch (error) {
        const message = productUploadErrorMessage(error);
        console.error('Product listing creation failed:', message);
        return res.status(400).json({ message });
    }
};

const updateProduct = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) return res.status(404).json({ message: 'Product not found' });
        if (req.user.role !== 'admin' && String(product.seller) !== String(req.user._id)) {
            return res.status(403).json({ message: 'You can only edit your own products' });
        }

        const { name, description, price, category, stock } = req.body;
        if (name !== undefined) product.name = name;
        if (description !== undefined) product.description = description;
        if (price !== undefined) product.price = price;
        if (category !== undefined) product.category = category;
        if (stock !== undefined) product.stock = stock;
        if (req.file) {
            const result = await cloudinary.uploader.upload(req.file.path);
            product.imageUrls = result.secure_url;
        }
        if (req.user.role === 'seller') {
            product.status = 'pending';
            product.reviewNote = '';
        }

        return res.status(200).json(await product.save());
    } catch (error) {
        return res.status(400).json({ message: productUploadErrorMessage(error) });
    }
};

const reviewProduct = async (req, res) => {
    try {
        const { status, reviewNote = '' } = req.body;
        if (!['active', 'rejected'].includes(status)) {
            return res.status(400).json({ message: 'Status must be active or rejected' });
        }
        const product = await Product.findById(req.params.id);
        if (!product) return res.status(404).json({ message: 'Product not found' });
        product.status = status;
        product.reviewNote = status === 'rejected' ? String(reviewNote).slice(0, 500) : '';
        return res.status(200).json(await product.save());
    } catch (error) {
        return res.status(400).json({ message: error.message || 'Unable to review product' });
    }
};

const deleteProduct = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) return res.status(404).json({ message: 'Product not found' });
        if (req.user.role !== 'admin' && String(product.seller) !== String(req.user._id)) {
            return res.status(403).json({ message: 'You can only delete your own products' });
        }
        await product.deleteOne();
        return res.status(200).json({ message: 'Product deleted successfully' });
    } catch (error) {
        return res.status(400).json({ message: error.message || 'Unable to delete product' });
    }
};

module.exports = { getProducts, getProductById, getSimilarProducts, getMyProducts, getAllProductsForAdmin, createProduct, updateProduct, reviewProduct, deleteProduct };
