import mongoose from 'mongoose';

const foodSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 1,
    },
    category: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    categoryRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      default: null,
    },
    image: {
      type: String,
      required: true,
      trim: true,
    },
    isVeg: {
      type: Boolean,
      default: true,
    },
    prepTime: {
      type: String,
      default: '15-20 mins',
      trim: true,
    },
    isAvailable: {
      type: Boolean,
      default: true,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    popularity: {
      type: Number,
      default: 50,
    },
    rating: {
      type: Number,
      default: null,
    },
    reviews: {
      type: String,
      default: null,
    },
    customizations: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

foodSchema.methods.toJSON = function toJSON() {
  const obj = this.toObject();
  return {
    _id: String(obj._id),
    id: obj.slug,
    slug: obj.slug,
    name: obj.name,
    description: obj.description,
    price: obj.price,
    category: obj.category,
    categoryRef: obj.categoryRef ? String(obj.categoryRef) : null,
    image: obj.image,
    isVeg: obj.isVeg,
    prepTime: obj.prepTime,
    isAvailable: obj.isAvailable,
    isActive: obj.isActive,
    popularity: obj.popularity,
    rating: obj.rating ?? undefined,
    reviews: obj.reviews ?? undefined,
    customizations: obj.customizations ?? [],
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
  };
};

export const FoodItem = mongoose.model('FoodItem', foodSchema);
export default FoodItem;
