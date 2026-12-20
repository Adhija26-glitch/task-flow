function authorize(...roles) {
  return function (req, res, next) {
    const role = req.user?.role?.toLowerCase();
    if (!role || !roles.some((allowedRole) => allowedRole.toLowerCase() === role)) {
      return res.status(403).json({ message: 'Forbidden: insufficient permissions' });
    }
    next();
  };
}

module.exports = { authorize };
