const express = require('express');
const multer = require('multer');
const { protect } = require('../middleware/authMiddleware');
const { admin } = require('../middleware/adminMiddleware');
const { sellerOrAdmin } = require('../middleware/sellerOrAdminMiddleware');
const {
    getProducts,
    getProductById,
    getSimilarProducts,
    getMyProducts,
    getAllProductsForAdmin,
    createProduct,
    updateProduct,
    reviewProduct,
    deleteProduct
} = require('../controller/productController');

const router = express.Router();
const upload = multer({ dest: 'upload/' });
const productImage = (req, res, next) => upload.single('image')(req, res, (error) => {
    if (error) return res.status(400).json({ message: error.message || 'Unable to upload product image' });
    return next();
});

router.get('/mine', protect, sellerOrAdmin, getMyProducts);
router.get('/admin/all', protect, admin, getAllProductsForAdmin);
router.put('/:id/review', protect, admin, reviewProduct);
router.get('/:id/similar', getSimilarProducts);
router.route('/').get(getProducts).post(protect, sellerOrAdmin, productImage, createProduct);
router.route('/:id')
    .get(getProductById)
    .put(protect, sellerOrAdmin, productImage, updateProduct)
    .delete(protect, sellerOrAdmin, deleteProduct);

module.exports = router;
