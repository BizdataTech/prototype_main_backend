import express from 'express';
import { createOrder, getOrderById, getAdminOrderById, getUserOrders, getAllOrders, updateOrderStatus, deleteOrder, updateOrderItemStatus } from '../controllers/orderController.js';
import verifyUser from "../middlewares/authentication2.js";
import authenticateAdmin from "../middlewares/authenticateAdmin.js";

const router = express.Router();

router.post('/orders', createOrder);
router.get('/orders/:id', verifyUser, getOrderById);
router.get('/orders/user/:userId', verifyUser, getUserOrders);
router.get('/admin/orders', authenticateAdmin, getAllOrders);
router.get('/admin/orders/:id', authenticateAdmin, getAdminOrderById);
router.put('/admin/orders/:id/status', authenticateAdmin, updateOrderStatus);
router.put('/admin/orders/:id/item/:itemId/status', authenticateAdmin, updateOrderItemStatus);
router.delete('/admin/orders/:id', authenticateAdmin, deleteOrder);
export default router;
