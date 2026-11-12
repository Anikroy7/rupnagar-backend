import { Router } from "express";
import { AuthRoutes } from "../modules/auth/auth.route";
import { UsersRoutes } from "../modules/user/user.route";
import { SkillRoutes } from "../modules/skill/skill.route";
import { PackageRoutes } from "../modules/package/package.route";
import { PersonalExpenseRoutes } from "../modules/personal-expense/personal-expense.route";

const router = Router();

const moduleRoutes = [
  {
    path: "/auth",
    route: AuthRoutes,
  },
  {
    path: "/users",
    route: UsersRoutes,
  },
  {
    path: "/skills",
    route: SkillRoutes,
  },
  {
    path: "/packages",
    route: PackageRoutes,
  },
  {
    path: "/personal-expenses",
    route: PersonalExpenseRoutes,
  },
];

moduleRoutes.forEach((route) => router.use(route.path, route.route));

export default router;
