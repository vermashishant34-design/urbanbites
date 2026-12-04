import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

categorySchema.methods.toJSON = function toJSON() {
  const obj = this.toObject();
  return {
    _id: String(obj._id),
    id: obj.slug,
    name: obj.name,
    slug: obj.slug,
    sortOrder: obj.sortOrder,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
  };
};

export const Category = mongoose.model('Category', categorySchema);
export default Category;
