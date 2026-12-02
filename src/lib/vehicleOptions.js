// Shared options for the admin vehicle + inventory pages.
export const STANDS = ["Stand 1", "Stand 2", "Stand 3", "Detailing Workshop", "Dekra"];
export const STATUSES = ["Available", "Reserved", "Sold"];

export const formatVehiclePrice = (price) => (price ? `R ${price.toLocaleString()}` : "Price on Request");
