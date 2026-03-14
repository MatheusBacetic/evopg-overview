/*
 * Snippet público derivado do componente "select premium" usado no EvoPG.
 *
 * A ideia foi transformar <select> nativo em um controle customizado sem
 * depender de framework. Este recorte mostra:
 * - heurística de ícone pelo contexto do campo
 * - sincronização entre select nativo e UI customizada
 * - abertura/fechamento do menu
 * - reconstruções automáticas quando as opções mudam
 */

function normalizeHint(value) {
    return String(value || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim()
        .toLowerCase();
}

function guessSelectIcon(select) {
    const explicit = String(select.dataset.selectGlassIcon || "").trim();
    if (explicit) return explicit;

    const labelText = [
        select.getAttribute("aria-label"),
        select.name,
        select.id,
        select.className
    ].filter(Boolean).join(" ");

    const hint = normalizeHint(labelText);
    if (/(categoria|finance|receita|despesa|custo)/.test(hint)) return "account_balance_wallet";
    if (/(cliente|perfil)/.test(hint)) return "person";
    if (/(origem|canal)/.test(hint)) return "hub";
    if (/(status|etapa|fase)/.test(hint)) return "local_offer";
    if (/(mes|data|periodo|competencia)/.test(hint)) return "calendar_month";
    return "tune";
}

function buildMenuItems(select, menu, onSelect) {
    menu.replaceChildren();

    Array.from(select.options).forEach(option => {
        const item = document.createElement("button");
        item.type = "button";
        item.className = "select-glass__item";
        item.textContent = option.textContent || "";
        item.disabled = option.disabled;

        if (option.selected) {
            item.classList.add("is-active");
        }

        item.addEventListener("click", () => onSelect(option.value));
        menu.appendChild(item);
    });
}

function upgradeSelect(select) {
    if (!(select instanceof HTMLSelectElement)) return;
    if (select.dataset.selectGlassMounted === "true") return;

    const wrapper = document.createElement("div");
    wrapper.className = "select-glass";

    const button = document.createElement("button");
    button.type = "button";
    button.className = "select-glass__button";
    button.setAttribute("aria-expanded", "false");

    const leading = document.createElement("span");
    leading.className = "select-glass__leading material-icons";
    leading.textContent = guessSelectIcon(select);

    const text = document.createElement("span");
    text.className = "select-glass__text";

    const caret = document.createElement("span");
    caret.className = "select-glass__caret material-icons";
    caret.textContent = "expand_more";

    const menu = document.createElement("div");
    menu.className = "select-glass__menu";

    button.appendChild(leading);
    button.appendChild(text);
    button.appendChild(caret);

    select.parentNode.insertBefore(wrapper, select);
    wrapper.appendChild(select);
    wrapper.appendChild(button);
    wrapper.appendChild(menu);

    function syncSelectedLabel() {
        const selectedOption = select.options[select.selectedIndex];
        text.textContent = selectedOption?.textContent || "Selecionar";
    }

    function closeMenu() {
        wrapper.classList.remove("is-open");
        button.setAttribute("aria-expanded", "false");
    }

    function openMenu() {
        document.querySelectorAll(".select-glass.is-open").forEach(node => {
            if (node !== wrapper) node.classList.remove("is-open");
        });
        wrapper.classList.add("is-open");
        button.setAttribute("aria-expanded", "true");
    }

    function handleSelect(value) {
        select.value = value;
        select.dispatchEvent(new Event("change", { bubbles: true }));
        syncSelectedLabel();
        buildMenuItems(select, menu, handleSelect);
        closeMenu();
    }

    buildMenuItems(select, menu, handleSelect);
    syncSelectedLabel();

    button.addEventListener("click", () => {
        wrapper.classList.contains("is-open") ? closeMenu() : openMenu();
    });

    document.addEventListener("click", event => {
        if (!wrapper.contains(event.target)) closeMenu();
    });

    // Quando o select recebe novas opções por JS, reconstruímos o menu.
    const observer = new MutationObserver(() => {
        buildMenuItems(select, menu, handleSelect);
        syncSelectedLabel();
    });

    observer.observe(select, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["disabled"]
    });

    select.dataset.selectGlassMounted = "true";
    select.classList.add("select-glass__native");
}

function mountSelectGlass(root = document) {
    root.querySelectorAll("select").forEach(upgradeSelect);
}
