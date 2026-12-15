export type DealType = "rent" | "daily" | "wanted" | "sale";
export type PropertyType = "studio" | "room" | "apartment" | "house";

export interface Listing {
  id: string;
  title: string;
  price: number;
  dealType: DealType;
  propertyType: PropertyType;
  rooms: number | null;
  area: number | null;
  floor: number | null;
  totalFloors: number | null;
  address: string;
  description: string;
  images: string[];
  phone: string;
  createdAt: number;
  furnished: boolean;
  appliances: boolean;
  petsAllowed: boolean;
  coLiving: boolean;
}
