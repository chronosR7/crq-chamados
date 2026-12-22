import { describe, expect, it } from "vitest";
import { canAccessAssetManagement, DEFAULT_ASSET_FILTERS, filterAssets, validateAssetInput, type Asset } from "./assets";

const assets: Asset[] = [
  { id: "1", assetNumber: "CRQ-001", category: "computacao", deviceType: "Notebook", hostname: "TIC-NB-01", departmentId: "tic", status: "em_uso", createdAt: "2026-01-01", updatedAt: "2026-01-01" },
  { id: "2", assetNumber: "CRQ-002", category: "impressao", deviceType: "Impressora", serialNumber: "SER-002", departmentId: "financeiro", status: "manutencao", createdAt: "2026-01-02", updatedAt: "2026-01-02" },
  { id: "3", assetNumber: "CRQ-003", category: "computacao", deviceType: "Desktop", departmentId: "financeiro", location: "Recepção", status: "estoque", createdAt: "2026-01-03", updatedAt: "2026-01-03" }
];

describe("asset filters", () => {
  it("returns all assets with default filters", () => {
    expect(filterAssets(assets, DEFAULT_ASSET_FILTERS)).toHaveLength(3);
  });

  it("combines category, status, and department filters", () => {
    expect(filterAssets(assets, { ...DEFAULT_ASSET_FILTERS, category: "computacao", status: "estoque", departmentId: "financeiro" }).map((asset) => asset.id))
      .toEqual(["3"]);
  });

  it("searches patrimonio, host name, serial, location, and device type case-insensitively", () => {
    for (const search of ["crq-001", "tic-nb-01", "ser-002", "recepção", "impressora"]) {
      expect(filterAssets(assets, { ...DEFAULT_ASSET_FILTERS, search })).toHaveLength(1);
    }
  });
});

describe("asset input validation", () => {
  it("requires a patrimônio number", () => {
    expect(validateAssetInput({ assetNumber: " ", category: "computacao", deviceType: "Notebook" })).toContain("patrimônio");
  });

  it("rejects a device type that does not belong to the selected category", () => {
    expect(validateAssetInput({ assetNumber: "CRQ-004", category: "rede", deviceType: "Notebook" })).toContain("tipo válido");
  });

  it("accepts a valid asset", () => {
    expect(validateAssetInput({ assetNumber: "CRQ-004", category: "rede", deviceType: "Switch" })).toBeNull();
  });
});

describe("asset access control", () => {
  it("allows only TIC to access the asset management view", () => {
    expect(canAccessAssetManagement("tic")).toBe(true);
    expect(canAccessAssetManagement("gestor")).toBe(false);
    expect(canAccessAssetManagement("usuario")).toBe(false);
    expect(canAccessAssetManagement(undefined)).toBe(false);
  });
});
