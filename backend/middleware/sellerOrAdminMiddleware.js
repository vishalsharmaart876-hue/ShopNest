const sellerOrAdmin = (req, res, next) => {
    if (req.user && ['seller', 'admin'].includes(req.user.role)) return next();
    return res.status(403).json({ message: 'A seller account is required to manage listings' });
};

module.exports = { sellerOrAdmin };
