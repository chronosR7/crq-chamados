import { createUuid } from "./id";
import { saveAssetInSupabase } from "./supabase";
import {
  ASSET_CATEGORIES,
  ASSET_STATUS_LABELS,
  DEFAULT_ASSET_FILTERS,
  assetCategoryLabel,
  assetTypesForCategory,
  filterAssets,
  validateAssetInput,
  type Asset,
  type AssetCategory,
  type AssetFilters,
  type AssetInput,
  type AssetStatus
} from "./assets";
import type { Department, User } from "./types";

let currentAssets: Asset[] = [];
let currentDepartments: Department[] = [];
let currentUsers: User[] = [];
let currentFilters: AssetFilters = { ...DEFAULT_ASSET_FILTERS };
let currentEditHandler: ((asset: Asset) => void) | undefined;

function escapeHtml(value: unknown) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character] ?? character);
}

function categoryOptions(selected: AssetCategory) {
  return ASSET_CATEGORIES.map((category) => `
    <option value="${category.id}" ${selected === category.id ? "selected" : ""}>${category.label}</option>
  `).join("");
}

function typeOptions(category: AssetCategory, selected = "") {
  return assetTypesForCategory(category).map((type) => `
    <option value="${escapeHtml(type)}" ${selected === type ? "selected" : ""}>${escapeHtml(type)}</option>
  `).join("");
}

function renderRows() {
  const body = document.querySelector<HTMLTableSectionElement>("#assets-table-body");
  const count = document.querySelector<HTMLElement>("#assets-results-count");
  if (!body || !count) return;
  const filtered = filterAssets(currentAssets, currentFilters);
  count.textContent = `${filtered.length} de ${currentAssets.length} ativo${currentAssets.length === 1 ? "" : "s"}`;
  body.innerHTML = filtered.length ? filtered.map((asset) => {
    const department = currentDepartments.find((item) => item.id === asset.departmentId)?.name ?? "—";
    const responsible = currentUsers.find((item) => item.id === asset.responsibleUserId)?.fullName ?? "—";
    return `
      <tr>
        <td><strong>${escapeHtml(asset.assetNumber)}</strong><small>${escapeHtml(asset.hostname || asset.serialNumber || "Sem identificação técnica")}</small></td>
        <td>${escapeHtml(assetCategoryLabel(asset.category))}<small>${escapeHtml(asset.deviceType)}</small></td>
        <td>${escapeHtml(department)}<small>${escapeHtml(asset.location || "Local não informado")}</small></td>
        <td>${escapeHtml(responsible)}</td>
        <td><span class="asset-status asset-status-${asset.status}">${escapeHtml(ASSET_STATUS_LABELS[asset.status])}</span></td>
        <td><button class="ghost-button asset-edit-button" type="button" data-asset-id="${escapeHtml(asset.id)}">Editar</button></td>
      </tr>
    `;
  }).join("") : `<tr><td colspan="6"><p class="empty-state">Nenhum ativo corresponde aos filtros.</p></td></tr>`;
  body.querySelectorAll<HTMLButtonElement>(".asset-edit-button").forEach((button) => {
    button.addEventListener("click", () => {
      const asset = currentAssets.find((item) => item.id === button.dataset.assetId);
      if (asset) currentEditHandler?.(asset);
    });
  });
}

export function renderAssetsView(assets: Asset[], departments: Department[], users: User[]) {
  currentAssets = assets;
  currentDepartments = departments;
  currentUsers = users;
  const computers = assets.filter((asset) => asset.category === "computacao").length;
  const statuses: AssetStatus[] = ["em_uso", "estoque", "manutencao", "baixado"];
  return `
    <div class="assets-page">
      <section class="panel assets-summary-panel">
        <div><span class="section-kicker">Patrimônio TIC</span><h2>Dispositivos do Conselho</h2><p>Cadastro patrimonial e identificação dos equipamentos.</p></div>
        <div class="assets-summary-metrics"><span><strong>${assets.length}</strong> ativos</span><span><strong>${computers}</strong> computadores</span></div>
        <button id="asset-create-button" class="primary-button" type="button"><i data-lucide="plus"></i>Novo patrimônio</button>
      </section>

      <section class="panel table-panel">
        <div class="panel-header"><div><span class="section-kicker">Inventário patrimonial</span><h2>Ativos cadastrados</h2></div><span id="assets-results-count" class="muted-text"></span></div>
        <div class="asset-filters" role="search" aria-label="Filtrar patrimônio">
          <label class="asset-search-field">Buscar<input id="asset-search" type="search" placeholder="Patrimônio, nome, série ou local" value="${escapeHtml(currentFilters.search)}" /></label>
          <label>Categoria<select id="asset-filter-category"><option value="todas">Todas</option>${ASSET_CATEGORIES.map((category) => `<option value="${category.id}" ${currentFilters.category === category.id ? "selected" : ""}>${category.label}</option>`).join("")}</select></label>
          <label>Departamento<select id="asset-filter-department"><option value="todos">Todos</option>${departments.map((department) => `<option value="${escapeHtml(department.id)}" ${currentFilters.departmentId === department.id ? "selected" : ""}>${escapeHtml(department.name)}</option>`).join("")}</select></label>
          <label>Situação<select id="asset-filter-status"><option value="todos">Todas</option>${statuses.map((status) => `<option value="${status}" ${currentFilters.status === status ? "selected" : ""}>${ASSET_STATUS_LABELS[status]}</option>`).join("")}</select></label>
          <button id="asset-filter-clear" class="ghost-button" type="button">Limpar filtros</button>
        </div>
        <div class="table-wrap"><table><thead><tr><th>Patrimônio / dispositivo</th><th>Categoria / tipo</th><th>Departamento / local</th><th>Responsável</th><th>Situação</th><th>Ações</th></tr></thead><tbody id="assets-table-body"></tbody></table></div>
      </section>
    </div>
  `;
}

function renderAssetForm(asset: Asset | undefined, departments: Department[], users: User[]) {
  const statuses: AssetStatus[] = ["em_uso", "estoque", "manutencao", "baixado"];
  const heading = asset ? `Editar patrimônio ${asset.assetNumber}` : "Novo patrimônio";
  return `
    <div class="assets-page asset-editor-page">
      <button id="asset-form-back" class="asset-back-button" type="button"><i data-lucide="arrow-left"></i>Voltar ao patrimônio</button>
      <section class="panel asset-editor-panel">
        <div class="asset-editor-heading"><span class="section-kicker">Patrimônio TIC</span><h2>${escapeHtml(heading)}</h2><p>Identificação, localização e situação do dispositivo.</p></div>
        <form id="asset-form" class="asset-form-grid">
          <label>Número de patrimônio<input name="assetNumber" required maxlength="80" autocomplete="off" placeholder="Ex.: CRQ-00123" value="${escapeHtml(asset?.assetNumber ?? "")}" /></label>
          <label>Categoria<select name="category" required>${categoryOptions(asset?.category ?? "computacao")}</select></label>
          <label>Tipo de dispositivo<select name="deviceType" required>${typeOptions(asset?.category ?? "computacao", asset?.deviceType ?? "Desktop")}</select></label>
          <label>Nome do computador<input name="hostname" maxlength="120" autocomplete="off" placeholder="Preenchido pelo inventário OCS" value="${escapeHtml(asset?.hostname ?? "")}" /></label>
          <label>Número de série<input name="serialNumber" maxlength="160" autocomplete="off" value="${escapeHtml(asset?.serialNumber ?? "")}" /></label>
          <label>Departamento<select name="departmentId"><option value="">Sem departamento</option>${departments.map((department) => `<option value="${escapeHtml(department.id)}" ${asset?.departmentId === department.id ? "selected" : ""}>${escapeHtml(department.name)}</option>`).join("")}</select></label>
          <label>Localização<input name="location" maxlength="160" autocomplete="off" placeholder="Ex.: Sala 12" value="${escapeHtml(asset?.location ?? "")}" /></label>
          <label>Responsável<select name="responsibleUserId"><option value="">Sem responsável</option>${users.filter((user) => user.active).sort((a, b) => a.fullName.localeCompare(b.fullName, "pt-BR")).map((user) => `<option value="${escapeHtml(user.id)}" ${asset?.responsibleUserId === user.id ? "selected" : ""}>${escapeHtml(user.fullName)}</option>`).join("")}</select></label>
          <label>Situação<select name="status" required>${statuses.map((status) => `<option value="${status}" ${asset?.status === status ? "selected" : ""}>${ASSET_STATUS_LABELS[status]}</option>`).join("")}</select></label>
          <label class="asset-notes-field">Observações<textarea name="notes" rows="3" maxlength="1000">${escapeHtml(asset?.notes ?? "")}</textarea></label>
          <div class="row-actions asset-form-actions"><button class="primary-button" type="submit"><i data-lucide="save"></i>Salvar patrimônio</button><button class="ghost-button" id="asset-form-cancel" type="button">Cancelar</button></div>
          <p id="asset-form-error" class="form-error" role="alert"></p>
        </form>
      </section>
    </div>
  `;
}

export function renderAssetFormView(assets: Asset[], departments: Department[], users: User[], selectedAssetId?: string) {
  currentAssets = assets;
  const asset = selectedAssetId ? assets.find((item) => item.id === selectedAssetId) : undefined;
  return renderAssetForm(asset, departments, users);
}

function syncAssetTypeOptions(form: HTMLFormElement, category: AssetCategory, selected = "") {
  const typeSelect = form.elements.namedItem("deviceType") as HTMLSelectElement | null;
  if (!typeSelect) return;
  typeSelect.innerHTML = typeOptions(category, selected);
}

export function bindAssetsView(onCreate: () => void, onEdit: (asset: Asset) => void) {
  const search = document.querySelector<HTMLInputElement>("#asset-search");
  const categoryFilter = document.querySelector<HTMLSelectElement>("#asset-filter-category");
  const departmentFilter = document.querySelector<HTMLSelectElement>("#asset-filter-department");
  const statusFilter = document.querySelector<HTMLSelectElement>("#asset-filter-status");
  document.querySelector<HTMLButtonElement>("#asset-create-button")?.addEventListener("click", onCreate);

  search?.addEventListener("input", () => { currentFilters.search = search.value; renderRows(); });
  categoryFilter?.addEventListener("change", () => { currentFilters.category = categoryFilter.value as AssetFilters["category"]; renderRows(); });
  departmentFilter?.addEventListener("change", () => { currentFilters.departmentId = departmentFilter.value; renderRows(); });
  statusFilter?.addEventListener("change", () => { currentFilters.status = statusFilter.value as AssetFilters["status"]; renderRows(); });
  document.querySelector<HTMLButtonElement>("#asset-filter-clear")?.addEventListener("click", () => {
    currentFilters = { ...DEFAULT_ASSET_FILTERS };
    if (search) search.value = "";
    if (categoryFilter) categoryFilter.value = "todas";
    if (departmentFilter) departmentFilter.value = "todos";
    if (statusFilter) statusFilter.value = "todos";
    renderRows();
  });

  currentEditHandler = onEdit;
  renderRows();
}

export function bindAssetFormView(selectedAssetId: string | undefined, onSaved: () => Promise<void>, onCancel: () => void) {
  const form = document.querySelector<HTMLFormElement>("#asset-form");
  if (!form) return;
  const formError = document.querySelector<HTMLElement>("#asset-form-error");
  const categorySelect = form.elements.namedItem("category") as HTMLSelectElement | null;
  categorySelect?.addEventListener("change", () => syncAssetTypeOptions(form, categorySelect.value as AssetCategory));
  document.querySelector<HTMLButtonElement>("#asset-form-back")?.addEventListener("click", onCancel);
  document.querySelector<HTMLButtonElement>("#asset-form-cancel")?.addEventListener("click", onCancel);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (formError) formError.textContent = "";
    const formData = new FormData(form);
    const category = String(formData.get("category") ?? "") as AssetCategory;
    const deviceType = String(formData.get("deviceType") ?? "");
    const assetNumber = String(formData.get("assetNumber") ?? "").trim();
    const validationError = validateAssetInput({ assetNumber, category, deviceType });
    if (validationError) {
      if (formError) formError.textContent = validationError;
      return;
    }
    const submit = form.querySelector<HTMLButtonElement>("button[type=submit]");
    if (submit) submit.disabled = true;
    try {
      const existingId = selectedAssetId ?? "";
      const payload: AssetInput = {
        id: existingId || createUuid(),
        assetNumber,
        category,
        deviceType,
        hostname: String(formData.get("hostname") ?? "").trim() || undefined,
        serialNumber: String(formData.get("serialNumber") ?? "").trim() || undefined,
        departmentId: String(formData.get("departmentId") ?? "") || undefined,
        location: String(formData.get("location") ?? "").trim() || undefined,
        responsibleUserId: String(formData.get("responsibleUserId") ?? "") || undefined,
        status: String(formData.get("status") ?? "em_uso") as AssetStatus,
        notes: String(formData.get("notes") ?? "").trim() || undefined
      };
      await saveAssetInSupabase(payload);
      await onSaved();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Não foi possível salvar o patrimônio.";
      if (formError) formError.textContent = /unique|duplicate/i.test(message)
        ? "Este número de patrimônio já está cadastrado."
        : message;
    } finally {
      if (submit) submit.disabled = false;
    }
  });

}
