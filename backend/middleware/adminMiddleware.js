const admin = (req,res,next) =>{
    if (req.user && req.user.role === 'admin'){
        next();

        //  agr user hmara admin hh to hi functions access honge nhi to else block run hoga 
        
    }
    else{
        res.status(403).json({ message: 'Access denied, admin only '});
    }
};
module.exports = {admin};