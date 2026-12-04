import mongoose from 'mongoose';

const cartItemSchema = new mongoose.Schema(
  {
    dishId: { type: String, required: true },
    cartKey: { type: String, required: true },
    name: { type: String, required: true },
    image: { type: String, default: '' },
    isVeg: { type: Boolean },
    unitPrice: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1, max: 50 },
    customizations: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { _id: false }
);

const cartSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    items: {
      type: [cartItemSchema],
      default: [],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

export const Cart = mongoose.model('Cart', cartSchema);
export default Cart;
