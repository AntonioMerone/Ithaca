import { escape as e, searchText } from "../notebookModel.js";
import { categoryKey } from "../tripDetails.js";

const choice = (action, label, value = "") =>
  `<button class="add-choice" type="button" data-action="${action}" data-id="${e(value)}">${e(label)}<span aria-hidden="true">›</span></button>`;

export function categoryChoices(data, query = "", currentGroup) {
  const search = query.trim();
  const attached = new Set(data.groups.map(group => group.categoryId));
  const recent = new Map();
  for (const item of data.items) {
    const updated = item.updatedAt || item.createdAt || "";
    if (updated > (recent.get(item.groupId) || "")) recent.set(item.groupId, updated);
  }
  const groups = [...data.groups].sort((a, b) => Number(b.id === currentGroup) - Number(a.id === currentGroup) ||
    (recent.get(b.id) || "").localeCompare(recent.get(a.id) || "") || a.order - b.order);
  const options = [
    ...groups.map(group => ({ key: "group:" + group.id, name: group.name })),
    ...data.categories.filter(category => !attached.has(category.id))
      .sort((a, b) => (b.updatedAt || b.createdAt || "").localeCompare(a.updatedAt || a.createdAt || ""))
      .map(category => ({ key: "catalog:" + category.id, name: category.name }))
  ];
  const exact = search && options.find(option => categoryKey(option.name) === categoryKey(search));
  const results = options.filter(category => category !== exact && (!search || searchText(category.name, search)));
  if (exact) results.unshift(exact);
  return results.slice(0, search ? 30 : 6).map(category => choice("add-choice", category.name, category.key)).join("") +
    (search && !exact ? choice("add-choice", "Usa o crea “" + search + "”", "name:" + search) : "") +
    (results.length > (search ? 30 : 6) ? '<p class="muted">Cerca per trovare altre categorie.</p>' : "");
}

export function addMenu(data, currentGroup) {
  return `<div class="add-options">
    ${choice("add-choice", "Informazione", "normal")}
    ${choice("add-choice", "Volo o trasporto", "transport")}
    ${choice("add-choice", "Soggiorno", "stay")}
    ${choice("new-journal", "Appunto")}
  </div>
  <form data-form="quick-category"><label class="field"><span>Categoria</span><input id="choose-category" name="name" autocomplete="off" placeholder="Cerca o scrivi un nuovo nome"></label></form>
  <div id="category-choices" class="add-categories">${categoryChoices(data, "", currentGroup)}</div>`;
}

export function catalogMenu(categories) {
  return `<ul class="catalog-list">${categories.map(category => `<li><strong>${e(category.name)}</strong>
    <button class="quiet" type="button" data-action="rename-catalog" data-id="${e(category.id)}" aria-label="Rinomina ${e(category.name)}">Rinomina</button>
    <button class="quiet danger" type="button" data-action="archive-catalog" data-id="${e(category.id)}" aria-label="Rimuovi ${e(category.name)} dal catalogo">Rimuovi</button></li>`).join("")}</ul>
    <button class="quiet" type="button" data-action="rename-catalog">+ Categoria</button>`;
}
