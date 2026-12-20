import { getUser } from "@/lib/services/get-user";

export const requireAdmin = async () => {
  const { user } = await getUser();

  if (user?.roles !== "admin") {
    return null;
  }

  return user;
};
