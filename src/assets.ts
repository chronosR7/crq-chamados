import type { Role } from "./types";

export const ASSET_CATEGORIES = [
  { id: "computacao", label: "Computação", types: ["Desktop", "Notebook", "Servidor"] },
  { id: "impressao", label: "Impressão", types: ["Impressora", "Multifuncional", "Scanner"] },
  { id: "rede", label: "Rede", types: ["Switch", "Roteador", "Ponto de acesso", "Firewall"] },
  { id: "telefonia", label: "Telefonia", types: ["Telefone IP", "Aparelho móvel"] },
  { id: "perifericos", label: "Periféricos", types: ["Monitor", "Nobreak", "Projetor", "Outro periférico"] }
] as const;

export type AssetCategory = typeof ASSET_CATEGORIES[number]["id"];
export type AssetStatus = "em_uso" | "estoque" | "manutencao" | "baixado";

export function canAccessAssetManagement(role: Role | null | undefined): role is "tic" {
  return role === "tic";
}

export interface Asset {
  id: string;
  assetNumber: string;
  category: AssetCategory;
  deviceType: string;
  hostname?: string;
  serialNumber?: string;
  departmentId?: string;
  location?: string;
  responsibleUserId?: string;
  status: AssetStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type AssetInput = Omit<Asset, "createdAt" | "updatedAt">;

export interface AssetFilters {
  search: string;
  category: "todas" | AssetCategory;
  status: "todos" | AssetStatus;
  departmentId: "todos" | string;
}

export const DEFAULT_ASSET_FILTERS: AssetFilters = {
  search: "",
  category: "todas",
  status: "todos",
  departmentId: "todos"
};

export const ASSET_STATUS_LABELS: Record<AssetStatus, string> = {
  em_uso: "Em uso",
  estoque: "Em estoque",
  manutencao: "Em manutenção",
  baixado: "Baixado"
};

export function assetCategoryLabel(category: AssetCategory) {
  return ASSET_CATEGORIES.find((item) => item.id === category)?.label ?? "Outra categoria";
}

export function assetTypesForCategory(category: AssetCategory) {
  return ASSET_CATEGORIES.find((item) => item.id === category)?.types ?? [];
}

export function filterAssets(assets: Asset[], filters: AssetFilters): Asset[] {
  const query = filters.search.trim().toLocaleLowerCase("pt-BR");
  return assets.filter((asset) => {
    if (filters.category !== "todas" && asset.category !== filters.category) return false;
    if (filters.status !== "todos" && asset.status !== filters.status) return false;
    if (filters.departmentId !== "todos" && asset.departmentId !== filters.departmentId) return false;
    if (!query) return true;
    return [asset.assetNumber, asset.hostname, asset.serialNumber, asset.location, asset.deviceType]
      .some((value) => value?.toLocaleLowerCase("pt-BR").includes(query));
  });
}

export function validateAssetInput(input: Pick<Asset, "assetNumber" | "category" | "deviceType">): string | null {
  if (!input.assetNumber.trim()) return "Informe o número de patrimônio.";
  if (input.assetNumber.trim().length > 80) return "O número de patrimônio deve ter até 80 caracteres.";
  if (!assetTypesForCategory(input.category).some((type) => type === input.deviceType)) {
    return "Selecione um tipo válido para a categoria escolhida.";
  }
  return null;
}
