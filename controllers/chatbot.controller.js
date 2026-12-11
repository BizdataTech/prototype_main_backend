import Order from "../models/orderModel.js";
import Product from "../models/product.model.js";

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const searchChatbotProducts = async (req, res) => {
  const query = typeof req.query.q === "string" ? req.query.q.trim() : "";

  if (query.length < 2 || query.length > 80) {
    return res.status(400).json({
      success: false,
      message: "Search text must be between 2 and 80 characters.",
    });
  }

  try {
    const products = await Product.find({
      $and: [
        { $or: [{ status: "Active" }, { status: { $exists: false } }] },
        {
          $or: [
            { product_title: { $regex: escapeRegex(query), $options: "i" } },
            { sku: { $regex: escapeRegex(query), $options: "i" } },
          ],
        },
      ],
    })
      .select("product_title product_type price sale_price stock variants")
      .limit(5)
      .lean();

    const results = products.map((product) => {
      const activeVariants =
        product.product_type === "Variable"
          ? (product.variants || []).filter(
              (variant) => variant.status !== "Inactive",
            )
          : [];
      const variantPrices = activeVariants
        .map((variant) => Number(variant.sale_price) || Number(variant.price))
        .filter((price) => price > 0);
      const price =
        variantPrices.length > 0
          ? Math.min(...variantPrices)
          : Number(product.sale_price) > 0
            ? Number(product.sale_price)
            : Number(product.price) || 0;
      const stock =
        activeVariants.length > 0
          ? activeVariants.reduce(
              (total, variant) => total + (Number(variant.stock) || 0),
              0,
            )
          : Number(product.stock) || 0;

      return {
        id: String(product._id),
        name: product.product_title || "Product",
        price,
        available: stock > 0,
      };
    });

    return res.json({ success: true, products: results });
  } catch (error) {
    console.error("Chatbot product search failed:", error);
    return res.status(500).json({
      success: false,
      message: "Product search is temporarily unavailable.",
    });
  }
};

export const getChatbotOrders = async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.user._id })
      .select("_id orderStatus createdAt totalAmount")
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    return res.json({
      success: true,
      orders: orders.map((order) => ({
        id: String(order._id).slice(-8).toUpperCase(),
        status: order.orderStatus,
        createdAt: order.createdAt,
        totalAmount: order.totalAmount,
      })),
    });
  } catch (error) {
    console.error("Chatbot order lookup failed:", error);
    return res.status(500).json({
      success: false,
      message: "Order tracking is temporarily unavailable.",
    });
  }
};
