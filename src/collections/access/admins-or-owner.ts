import type { Access } from "payload";
import { hasRole, or } from "./index";

const owner: Access = ({ req }) =>
  req.user ? { user: { equals: req.user.id } } : false;

export const adminsOrOwner = or(hasRole("admin"), owner);
