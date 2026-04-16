// @ts-check

import { parseCsv } from "../../utils/csv.js";

export async function parseTabularRowsFromFile(file) {
  const ext = getExtension(file.name);
  if (ext === "csv") {
    const text = await file.text();
    return parseCsv(text);
  }

  if (ext === "xlsx") {
    if (!window.ExcelJS) {
      throw new Error("Excel parser is not loaded. Refresh and try again.");
    }
    const arrayBuffer = await file.arrayBuffer();
    const workbook = new window.ExcelJS.Workbook();
    await workbook.xlsx.load(arrayBuffer);
    const worksheet = workbook.worksheets[0];
    if (!worksheet) {
      return [];
    }

    const rows = [];
    worksheet.eachRow((row) => {
      const values = [];
      row.eachCell({ includeEmpty: true }, (cell) => {
        values.push(String(cell.text ?? "").trim());
      });
      rows.push(values);
    });
    return rows.filter((row) => row.some((value) => value.length > 0));
  }

  throw new Error("Supported tabular formats are .csv and .xlsx.");
}

export async function parseBusinessRowsFromDocx(file) {
  const ext = getExtension(file.name);
  if (ext !== "docx") {
    throw new Error("Word import requires a .docx file.");
  }

  if (!window.mammoth) {
    throw new Error("Word parser is not loaded. Refresh and try again.");
  }

  const arrayBuffer = await file.arrayBuffer();
  const { value } = await window.mammoth.extractRawText({ arrayBuffer });
  const lines = value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const rows = [["client", "description", "amount", "date"]];
  const record = {};

  const flushRecord = () => {
    if (!Object.keys(record).length) return;
    rows.push([
      record.client || "",
      record.description || "",
      record.amount || "",
      record.date || ""
    ]);
    Object.keys(record).forEach((key) => delete record[key]);
  };

  for (const line of lines) {
    if (/^client:/i.test(line)) record.client = line.replace(/^client:\s*/i, "");
    else if (/^description:/i.test(line)) record.description = line.replace(/^description:\s*/i, "");
    else if (/^amount:/i.test(line)) record.amount = line.replace(/^amount:\s*/i, "");
    else if (/^date:/i.test(line)) record.date = line.replace(/^date:\s*/i, "");
    else if (/^---+$/.test(line)) flushRecord();
  }
  flushRecord();

  return rows;
}

function getExtension(fileName) {
  const parts = fileName.toLowerCase().split(".");
  return parts.length > 1 ? parts.at(-1) : "";
}
