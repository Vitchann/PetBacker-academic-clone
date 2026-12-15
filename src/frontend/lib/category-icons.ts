import { Bath, Car, Footprints, House, Moon, Sun, type LucideIcon } from "lucide-react";

// Kept out of the client components: a Server Component cannot read values exported by a "use client" module.
export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  "Pet Boarding": Moon, "Pet Daycare": Sun, "Dog Walking": Footprints, "Pet Grooming": Bath, "House Sitting": House, "Pet Taxi": Car,
};
