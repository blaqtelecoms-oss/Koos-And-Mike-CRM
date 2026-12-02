import * as XLSX from "xlsx";
import { STATUSES } from "./vehicleOptions.js";
import { daysInStock, estimatedGross, buildVehicleIssueIndex, vehicleIssues } from "./vehicleStock.js";

const pad = (value) => String(value).padStart(2, "0");
const normalize = (value) => String(value ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");

const cleanText = (value) => {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  return text || null;
};

const toNumber = (value) => {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  const cleaned = String(value).replace(/[^0-9.-]/g, "");
  if (!cleaned) return null;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
};

const toISODate = (value) => {
  if (!value) return null;
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
  }
  if (typeof value === "string") {
    const text = value.trim();
    const match = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) return `${match[1]}-${match[2]}-${match[3]}`;
    const parsed = new Date(text);
    if (!Number.isNaN(parsed.getTime())) {
      return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}`;
    }
  }
  return null;
};

const COLUMN_ALIASES = {
  stock_no: ["stockno"],
  date_in_stock: ["dateinstock"],
  year: ["year"],
  make: ["make"],
  model: ["modelderivative", "model"],
  mileage: ["mileagekm", "mileage"],
  colour: ["colour", "color"],
  transmission: ["transmission"],
  fuel: ["fuel"],
  registration: ["registration"],
  vin: ["vin"],
  cost_price: ["costpricer", "costprice"],
  price: ["askingpricer", "askingprice", "price"],
  status: ["status"],
  date_sold: ["datesold"],
  sold_price: ["soldpricer", "soldprice"],
  notes: ["noteslocation", "notes"],
};

export const REGISTER_HEADERS = [
  "Stock No.", "Date in stock", "Year", "Make", "Model / derivative", "Mileage (km)",
  "Colour", "Transmission", "Fuel", "Registration", "VIN", "Cost price (R)",
  "Asking price (R)", "Status", "Date sold", "Sold price (R)", "Notes / location",
  "Days in stock", "Est. gross (R)", "Data check", "Available sequence",
];

export const buildVehicleTitle = (record) => {
  const parts = [record.year, record.make, record.model].filter(Boolean);
  if (record.mileage !== null && record.mileage !== undefined) parts.push(`${Number(record.mileage).toLocaleString()} km`);
  return parts.join(" | ") || record.stock_no || "Vehicle";
};

export const parseVehicleWorkbook = async (file) => {
  const workbook = XLSX.read(await file.arrayBuffer(), { cellDates: true });
  const sheetName = workbook.SheetNames.find((name) => /vehicle\s*register/i.test(name)) || workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "", raw: true });

  const headerRowIndex = rows.findIndex((row) => row.some((cell) => normalize(cell) === "stockno"));
  if (headerRowIndex === -1) throw new Error("Could not find the Vehicle Register headers — the file needs a Stock No. column.");

  const fieldAt = {};
  rows[headerRowIndex].forEach((cell, index) => {
    const key = normalize(cell);
    const field = Object.entries(COLUMN_ALIASES).find(([, aliases]) => aliases.includes(key))?.[0];
    if (field && fieldAt[field] === undefined) fieldAt[field] = index;
  });

  const records = [];
  const errors = [];
  const seenStock = new Set();

  for (let rowIndex = headerRowIndex + 1; rowIndex < rows.length; rowIndex++) {
    const row = rows[rowIndex];
    const raw = {};
    Object.entries(fieldAt).forEach(([field, index]) => { raw[field] = row[index]; });
    if (!Object.values(raw).some((value) => String(value ?? "").trim() !== "")) continue;

    const stockNo = cleanText(raw.stock_no);
    if (!stockNo) {
      errors.push(`Row ${rowIndex + 1}: missing Stock No. — skipped.`);
      continue;
    }
    const key = stockNo.toLowerCase();
    if (seenStock.has(key)) {
      errors.push(`Row ${rowIndex + 1}: duplicate Stock No. “${stockNo}” in the file — skipped.`);
      continue;
    }
    seenStock.add(key);

    const status = cleanText(raw.status);
    records.push({
      stock_no: stockNo,
      date_in_stock: toISODate(raw.date_in_stock),
      year: toNumber(raw.year),
      make: cleanText(raw.make),
      model: cleanText(raw.model),
      mileage: toNumber(raw.mileage),
      colour: cleanText(raw.colour),
      transmission: cleanText(raw.transmission),
      fuel: cleanText(raw.fuel),
      registration: cleanText(raw.registration),
      vin: cleanText(raw.vin),
      cost_price: toNumber(raw.cost_price),
      price: toNumber(raw.price),
      status: status && STATUSES.includes(status) ? status : null,
      date_sold: toISODate(raw.date_sold),
      sold_price: toNumber(raw.sold_price),
      notes: cleanText(raw.notes),
    });
  }

  return { records, errors, sheetName };
};

export const buildVehicleWorkbook = (vehicles) => {
  const index = buildVehicleIssueIndex(vehicles);
  let availableSequence = 0;
  const dataRows = vehicles.map((vehicle) => {
    const isAvailable = vehicle.status === "Available";
    if (isAvailable) availableSequence += 1;
    return [
      vehicle.stock_no || "",
      vehicle.date_in_stock || "",
      vehicle.year ?? "",
      vehicle.make || "",
      vehicle.model || "",
      vehicle.mileage ?? "",
      vehicle.colour || "",
      vehicle.transmission || "",
      vehicle.fuel || "",
      vehicle.registration || "",
      vehicle.vin || "",
      vehicle.cost_price ?? "",
      vehicle.price ?? "",
      vehicle.status || "",
      vehicle.date_sold || "",
      vehicle.sold_price ?? "",
      vehicle.notes || "",
      daysInStock(vehicle) ?? "",
      estimatedGross(vehicle) ?? "",
      vehicleIssues(vehicle, index).join(" · ") || "OK",
      isAvailable ? availableSequence : "",
    ];
  });

  const rows = [
    ["VEHICLE REGISTER  |  Master data"],
    ["Exported from the Koos & Mike Cars inventory"],
    [],
    [],
    REGISTER_HEADERS,
    ...dataRows,
  ];

  const sheet = XLSX.utils.aoa_to_sheet(rows);
  sheet["!cols"] = [
    { wch: 12 }, { wch: 13 }, { wch: 7 }, { wch: 14 }, { wch: 34 }, { wch: 12 },
    { wch: 11 }, { wch: 13 }, { wch: 10 }, { wch: 13 }, { wch: 20 }, { wch: 13 },
    { wch: 15 }, { wch: 11 }, { wch: 12 }, { wch: 13 }, { wch: 28 },
    { wch: 12 }, { wch: 13 }, { wch: 20 }, { wch: 16 },
  ];
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, "Vehicle Register");
  return workbook;
};

export const downloadVehicleWorkbook = (vehicles) => {
  XLSX.writeFile(buildVehicleWorkbook(vehicles), `Vehicle Register ${new Date().toISOString().slice(0, 10)}.xlsx`);
};
