import httpStatus from "http-status";
import AppError from "../../errors/AppError";
import { Category, DEFAULT_CATEGORIES } from "./category.model";

const collation = { locale: "en", strength: 2 } as const;

const getCategories = async (onlyActive: boolean) =>
  Category.find(onlyActive ? { isActive: true } : {}).sort({ name: 1 }).select("-__v");

const createCategory = async (name: string) => {
  const exists = await Category.findOne({ name: name.trim() }).collation(collation);
  if (exists) throw new AppError(httpStatus.CONFLICT, "Category already exists");
  return Category.create({ name: name.trim() });
};

const updateCategory = async (id: string, payload: { name?: string; isActive?: boolean }) => {
  const doc = await Category.findById(id);
  if (!doc) throw new AppError(httpStatus.NOT_FOUND, "Category not found");
  if (payload.name !== undefined) {
    const clash = await Category.findOne({ name: payload.name.trim(), _id: { $ne: id } }).collation(collation);
    if (clash) throw new AppError(httpStatus.CONFLICT, "Category already exists");
    doc.name = payload.name.trim();
  }
  if (payload.isActive !== undefined) doc.isActive = payload.isActive;
  return doc.save();
};

const deleteCategory = async (id: string) => {
  const doc = await Category.findByIdAndDelete(id);
  if (!doc) throw new AppError(httpStatus.NOT_FOUND, "Category not found");
  return doc;
};

// Idempotent: only inserts defaults that don't exist yet.
export const seedDefaultCategories = async () => {
  for (const name of DEFAULT_CATEGORIES) {
    const exists = await Category.findOne({ name }).collation(collation);
    if (!exists) await Category.create({ name });
  }
};

export const CategoryServices = { getCategories, createCategory, updateCategory, deleteCategory };
