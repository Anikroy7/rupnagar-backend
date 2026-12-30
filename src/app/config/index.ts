import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.join(process.cwd(), ".env") });

export default {
  port: process.env.PORT,
  database_url: process.env.DATABASE_URL,
  bcrypt_salt_rounds: process.env.BCRYPT_SALT_ROUND,
  NODE_ENV: process.env.NODE_ENV,
  jwt_access_secret: process.env.JWT_ACCESS_SECRET,
  jwt_access_expires_in: process.env.JWT_ACCESS_EXPIRES_IN,
  send_email_ui_link: process.env.SEND_EMAIL_UI_LINK,
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME || process.env.CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY || process.env.API__KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET || process.env.API_SECRET,
  admin_email: process.env.ADMIN_EMAIL,
  admin_password: process.env.ADMIN_PASSWORD,
  admin_name: process.env.ADMIN_NAME,
  smtp_user: process.env.SMTP_USER,
  smtp_pass: process.env.SMTP_PASS,
  payBaseUrl: process.env.AAMARPAY_BASE_URL,
  storeId: process.env.AAMARPAY_STORE_ID,
  signatureKey: process.env.AAMARPAY_SIGNATURE_KEY,
  server_base_url: process.env.SERVER_BASE_URL,
  client_base_url: process.env.CLIENT_BASE_URL,
  jwt_refresh_secret: process.env.JWT_REFRESH_SECRET,
  jwt_refresh_expires_in: process.env.JWT_REFRESH_EXPIRES_IN,
};
