import { Schema, model } from "mongoose";
import {
  PersonalExpenseModel,
  TPersonalExpense,
} from "./personal-expense.interface";

const personalExpenseSchema = new Schema<TPersonalExpense, PersonalExpenseModel>(
  {
    purpose: {
      type: String,
      required: true,
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
  },
  { timestamps: true },
);

export const PersonalExpense = model<TPersonalExpense, PersonalExpenseModel>(
  "PersonalExpense",
  personalExpenseSchema,
);