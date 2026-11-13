import { Router } from "express";
import { bingoRoutes } from "./bingos.js";
import { bookRoutes } from "./books.js";
import { cardRoutes } from "./cards.js";
import { catalogueRoutes } from "./catalogue.js";
import { cellRoutes } from "./cells.js";
import { friendRoutes } from "./friends.js";
import { meRoutes } from "./me.js";
import { publicRoutes } from "./public.js";

export const routes = Router();
routes.use(publicRoutes);
routes.use(catalogueRoutes);
routes.use(cellRoutes);
routes.use(meRoutes);
routes.use(friendRoutes);
routes.use(bingoRoutes);
routes.use(bookRoutes);
routes.use(cardRoutes);
