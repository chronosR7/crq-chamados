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
      </section>

      <details class="panel assets-form-panel" id="asset-form-panel">
        <summary><span class="section-kicker">Cadastro</span><strong id="asset-form-heading">Adicionar patrimônio</strong></summary>
        <form id="asset-form" class="asset-form-grid">
          <input type="hidden" name="id" />
          <label>Número de patrimônio<input name="assetNumber" required maxlength="80" autocomplete="off" placeholder="Ex.: CRQ-00123" /></label>
          <label>Categoria<select name="category" required>${categoryOptions("computacao")}</select></label>
          <label>Tipo de dispositivo<select name="deviceType" required>${typeOptions("computacao")}</select></label>
          <label>Nome do computador<input name="hostname" maxlength="120" autocomplete="off" placeholder="Preenchido pelo inventário OCS" /></label>
          <label>Número de série<input name="serialNumber" maxlength="160" autocomplete="off" /></label>
          <label>Departamento<select name="departmentId"><option value="">Sem departamento</option>${departments.map((department) => `<option value="${escapeHtml(department.id)}">${escapeHtml(department.name)}</option>`).join("")}</select></label>
          <label>Localização<input name="location" maxlength="160" autocomplete="off" placeholder="Ex.: Sala 12" /></label>
          <label>Responsável<select name="responsibleUserId"><option value="">Sem responsável</option>${users.filter((user) => user.active).sort((a, b) => a.fullName.localeCompare(b.fullName, "pt-BR")).map((user) => `<option value="${escapeHtml(user.id)}">${escapeHtml(user.fullName)}</option>`).join("")}</select></label>
          <label>Situação<select name="status" required>${statuses.map((status) => `<option value="${status}">${ASSET_STATUS_LABELS[status]}</option>`).join("")}</select></label>
          <label class="asset-notes-field">Observações<textarea name="notes" rows="2" maxlength="1000"></textarea></label>
          <div class="row-actions asset-form-actions"><button class="primary-button" type="submit"><i data-lucide="save"></i>Salvar ativo</button><button class="ghost-button" id="asset-form-cancel" type="button">Cancelar</button></div>
          <p id="asset-form-error" class="form-error" role="alert"></p>
        </form>
      </details>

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

function resetAssetForm() {
  const form = document.querySelector<HTMLFormElement>("#asset-form");
  const panel = document.querySelector<HTMLDetailsElement>("#asset-form-panel");
  const heading = document.querySelector<HTMLElement>("#asset-form-heading");
  if (!form) return;
  form.reset();
  const id = form.elements.namedItem("id") as HTMLInputElement | null;
  if (id) id.value = "";
  if (heading) heading.textContent = "Adicionar patrimônio";
  if (panel) panel.open = false;
  syncAssetTypeOptions(form, "computacao");
}

function syncAssetTypeOptions(form: HTMLFormElement, category: AssetCategory, selected = "") {
  const typeSelect = form.elements.namedItem("deviceType") as HTMLSelectElement | null;
  if (!typeSelect) return;
  typeSelect.innerHTML = typeOptions(category, selected);
}

export function bindAssetsView(onSaved: () => Promise<void>) {
  const form = document.querySelector<HTMLFormElement>("#asset-form");
  if (!form) return;
  const search = document.querySelector<HTMLInputElement>("#asset-search");
  const categoryFilter = document.querySelector<HTMLSelectElement>("#asset-filter-category");
  const departmentFilter = document.querySelector<HTMLSelectElement>("#asset-filter-department");
  const statusFilter = document.querySelector<HTMLSelectElement>("#asset-filter-status");
  const formError = document.querySelector<HTMLElement>("#asset-form-error");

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

  const categorySelect = form.elements.namedItem("category") as HTMLSelectElement | null;
  categorySelect?.addEventListener("change", () => syncAssetTypeOptions(form, categorySelect.value as AssetCategory));
  document.querySelector<HTMLButtonElement>("#asset-form-cancel")?.addEventListener("click", resetAssetForm);
  currentEditHandler = (asset) => {
      const panel = document.querySelector<HTMLDetailsElement>("#asset-form-panel");
      const heading = document.querySelector<HTMLElement>("#asset-form-heading");
      if (panel) panel.open = true;
      if (heading) heading.textContent = `Editar patrimônio ${asset.assetNumber}`;
      for (const [key, value] of Object.entries({
        id: asset.id, assetNumber: asset.assetNumber, hostname: asset.hostname ?? "", serialNumber: asset.serialNumber ?? "",
        departmentId: asset.departmentId ?? "", location: asset.location ?? "", responsibleUserId: asset.responsibleUserId ?? "",
        status: asset.status, notes: asset.notes ?? ""
      })) {
        const input = form.elements.namedItem(key) as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null;
        if (input) input.value = String(value);
      }
      if (categorySelect) {
        categorySelect.value = asset.category;
        syncAssetTypeOptions(form, asset.category, asset.deviceType);
      }
      form.scrollIntoView({ behavior: "smooth", block: "center" });
  };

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
      const existingId = String(formData.get("id") ?? "").trim();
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
      resetAssetForm();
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

  renderRows();
}
