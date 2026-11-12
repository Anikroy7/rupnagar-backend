import { Model, Types } from "mongoose";

export type TPersonalExpense = {
  purpose: string;
  price: number;
  userId: Types.ObjectId | string;
};

export interface PersonalExpenseModel extends Model<TPersonalExpense> {}