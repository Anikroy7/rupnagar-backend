import config from "../config";
import { seedDefaultCategories } from "../modules/category/category.service";
import { UserRole } from "../modules/user/user.enums";
import { Booking } from "../modules/booking/booking.model";
import { Category } from "../modules/category/category.model";
import { Conversation, Message } from "../modules/chat/chat.model";
import { ArtistCategory } from "../modules/artist-category/artist-category.model";
import { User } from "../modules/user/user.model";

export const seedAdmin = async () => {
  if (await User.exists({ role: UserRole.ADMIN })) return;
  if (!config.admin_email || !config.admin_password) {
    console.log("No admin exists and ADMIN_EMAIL / ADMIN_PASSWORD are not set; skipping admin seed.");
    return;
  }
  await User.create({
    name: config.admin_name || "Admin",
    email: config.admin_email,
    password: config.admin_password,
    phone: "0000000000",
    address: "Dhaka",
    role: UserRole.ADMIN,
    isVerified: true,
  });
  console.log(`Seeded admin account: ${config.admin_email}`);
};

export const runSeeds = async () => {
  // make sure unique indexes (double-booking guard, one chat per client and artist, etc.) exist before serving traffic
  await Promise.all([Booking.init(), Category.init(), ArtistCategory.init(), Conversation.init(), Message.init()]);
  await seedDefaultCategories();
  await seedAdmin();
};
