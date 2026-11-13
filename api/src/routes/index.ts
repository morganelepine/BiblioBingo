import { Router } from "express";
import { catalogueRoutes } from "./catalogue.js";
import { publicRoutes } from "./public.js";

export const routes = Router();
routes.use(publicRoutes);
routes.use(catalogueRoutes);
