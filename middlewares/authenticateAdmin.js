import { verifyAdminToken } from "../utils/adminToken.js";

const authenticateAdmin = (req, res, next) => {
  try {
    let token =
      req.cookies?.admin_token ||
      req.cookies?.token ||
      (req.headers?.authorization?.startsWith("Bearer ")
        ? req.headers.authorization.split(" ")[1]
        : null);
    if (!token) {
      return res.status(401).json({ message: "Admin authentication required" });
    }
    let payload = verifyAdminToken(token);
    req.adminId = payload.adminId;

    next();
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired admin session" });
  }
};

export default authenticateAdmin;
