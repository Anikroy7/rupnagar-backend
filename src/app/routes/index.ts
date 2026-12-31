import { Router } from "express";
import { AuthRoutes } from "../modules/auth/auth.route";
import { UsersRoutes } from "../modules/user/user.route";
import { PackageRoutes } from "../modules/package/package.route";
import { CategoryRoutes } from "../modules/category/category.route";
import { ArtistCategoryRoutes } from "../modules/artist-category/artist-category.route";
import { ArtistProfileRoutes } from "../modules/artist-profile/artist-profile.route";
import { AvailabilityRoutes } from "../modules/availability/availability.route";
import { BookingRoutes } from "../modules/booking/booking.route";
import { ArtistRoutes } from "../modules/artist/artist.route";
import { SavedArtistRoutes } from "../modules/saved-artist/saved-artist.route";
import { AdminRoutes } from "../modules/admin/admin.route";
import { ChatRoutes } from "../modules/chat/chat.route";

const router = Router();

const moduleRoutes = [
  { path: "/auth", route: AuthRoutes },
  { path: "/users", route: UsersRoutes },
  { path: "/packages", route: PackageRoutes },
  { path: "/categories", route: CategoryRoutes },
  { path: "/artist-categories", route: ArtistCategoryRoutes },
  { path: "/artist-profile", route: ArtistProfileRoutes },
  { path: "/availability", route: AvailabilityRoutes },
  { path: "/bookings", route: BookingRoutes },
  { path: "/artists", route: ArtistRoutes },
  { path: "/saved-artists", route: SavedArtistRoutes },
  { path: "/admin", route: AdminRoutes },
  { path: "/chats", route: ChatRoutes },
];

moduleRoutes.forEach((route) => router.use(route.path, route.route));

export default router;
