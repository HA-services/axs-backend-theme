/** @odoo-module **/
/*
 * AXSync Backend Theme: panels, app drawer and sidebar.
 *
 * The panels are built with plain DOM elements appended to <body>, outside the Odoo component tree, so that they
 * behave the same on every supported Odoo version. Every text coming from the database is set with textContent.
 */
import { session } from "@web/session";
import { _t } from "@web/core/l10n/translation";

const STORAGE_PREFIX = "axs_theme_";

// ------------------------------------------------------------------ small DOM helper

export function h(tag, attrs = {}, ...children) {
    const el = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs || {})) {
        if (value === undefined || value === null || value === false) {
            continue;
        }
        if (key.startsWith("on") && typeof value === "function") {
            el.addEventListener(key.slice(2).toLowerCase(), value);
        } else if (key === "class") {
            el.className = value;
        } else if (key === "style" && typeof value === "object") {
            Object.assign(el.style, value);
        } else if (key === "text") {
            el.textContent = value;
        } else {
            el.setAttribute(key, value === true ? "" : value);
        }
    }
    for (const child of children.flat()) {
        if (child === null || child === undefined || child === false) {
            continue;
        }
        el.append(child instanceof Node ? child : document.createTextNode(String(child)));
    }
    return el;
}

// Odoo 20 replaced Font Awesome with Material Symbols: same icons, other names
const MATERIAL = {
    "fa-th": "grid_view",
    "fa-bookmark-o": "bookmark",
    "fa-bookmark": "bookmark",
    "fa-check-square-o": "check_box",
    "fa-moon-o": "dark_mode",
    "fa-sun-o": "light_mode",
    "fa-sliders": "tune",
    "fa-paint-brush": "brush",
    "fa-times": "close",
    "fa-search": "search",
    "fa-star": "star",
    "fa-star-o": "star",
    "fa-trash-o": "delete",
    "fa-plus": "add",
    "fa-angle-double-left": "keyboard_double_arrow_left",
    "fa-angle-double-right": "keyboard_double_arrow_right",
    "fa-arrows-alt": "open_with",
    "fa-search-plus": "zoom_in",
    "fa-search-minus": "zoom_out",
    "fa-refresh": "refresh",
    "fa-bug": "bug_report",
    "fa-eyedropper": "colorize",
    "fa-picture-o": "image",
    "fa-check": "check",
};
const FILLED = ["fa-bookmark", "fa-star"];

const icon = (name, extra = "") => {
    if (session.axs_theme && session.axs_theme.icon_mode === "oi") {
        const [base, ...rest] = name.split(" ");
        return h("i", {
            class: `oi ${FILLED.includes(base) ? "oi-filled" : ""} ${rest.filter((c) => c !== "fa-2x").join(" ")} ${rest.includes("fa-2x") ? "oi-2x" : ""} ${extra}`,
            "data-icon": MATERIAL[base] || "circle", "aria-hidden": "true",
        });
    }
    return h("i", { class: `fa ${name} ${extra}`, "aria-hidden": "true" });
};

// ------------------------------------------------------------------ theme values (mirrors theme_options.py)

function contrast(hex) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6 ? "#1f2328" : "#ffffff";
}

export function headValues(info, prefs) {
    const palette = info.palettes[prefs.palette];
    const primary = prefs.palette === "custom" ? prefs.primary_color : palette[1];
    const navbar = prefs.palette === "custom" ? prefs.navbar_color : palette[2];
    let drawer;
    if (prefs.drawer === "custom") {
        drawer = prefs.drawer_color;
    } else if (prefs.drawer === "image" && info.drawer_image_url) {
        drawer = `center / cover no-repeat url('${info.drawer_image_url}')`;
    } else {
        drawer = (info.drawers[prefs.drawer] || info.drawers.dusk)[1];
    }
    const classes = [
        "o_axs_theme", `o_axs_layout_${prefs.layout}`, `o_axs_icon_${prefs.icon_shape}`,
        `o_axs_font_${prefs.font}`, `o_axs_fs_${prefs.font_size}`, `o_axs_input_${prefs.input_style}`,
        `o_axs_check_${prefs.checkbox_style}`, `o_axs_radio_${prefs.radio_style}`,
        `o_axs_sep_${prefs.separator_style}`, `o_axs_tab_${prefs.tab_style}`, `o_axs_anim_${prefs.popup_anim}`,
        `o_axs_loader_${prefs.loader}`, `o_axs_density_${prefs.list_density}`, `o_axs_chatter_${prefs.chatter}`,
    ];
    if (prefs.dark) {
        classes.push("o_axs_dark");
    }
    if (prefs.list_striped) {
        classes.push("o_axs_striped");
    }
    if (prefs.sticky_list) {
        classes.push("o_axs_sticky");
    }
    if (prefs.sidebar_pinned && prefs.layout === "sidebar") {
        classes.push("o_axs_pinned");
    }
    if (contrast(navbar) === "#ffffff") {
        classes.push("o_axs_navbar_dark");
    }
    if (["blush", "mist"].includes(prefs.drawer) || (prefs.drawer === "custom" && contrast(prefs.drawer_color) !== "#ffffff")) {
        classes.push("o_axs_drawer_light");
    }
    const vars = {
        "--axs-primary": primary,
        "--axs-on-primary": contrast(primary),
        "--axs-navbar": navbar,
        "--axs-on-navbar": contrast(navbar),
        "--axs-drawer-bg": drawer,
        "--axs-zoom": String(parseInt(prefs.zoom, 10) / 100),
    };
    const family = info.font_families[prefs.font];
    if (family) {
        vars["--axs-font"] = `'${family}'`;
    }
    return { classes, vars };
}

export function applyPrefs(info, prefs) {
    const root = document.documentElement;
    for (const cls of [...root.classList]) {
        if (cls.startsWith("o_axs_")) {
            root.classList.remove(cls);
        }
    }
    const { classes, vars } = headValues(info, prefs);
    root.classList.add(...classes);
    for (const [name, value] of Object.entries(vars)) {
        root.style.setProperty(name, value);
    }
    if (!vars["--axs-font"]) {
        root.style.removeProperty("--axs-font");
    }
}

// ------------------------------------------------------------------ the controller

export class ThemeController {
    constructor(env, services) {
        this.env = env;
        this.orm = services.orm;
        this.menu = services.menu;
        this.notification = services.notification;
        this.info = session.axs_theme;
        this.panel = null;
        this.drawer = null;
        this.sidebar = null;
        this.categories = null;
        this._onKeydown = this._onKeydown.bind(this);
    }

    get prefs() {
        return this.info.prefs;
    }

    async save(values, scope = "user") {
        const darkBefore = this.prefs.dark;
        this.info = Object.assign(this.info, await this.orm.call("res.users", "axs_theme_save", [values, scope]));
        session.axs_theme = this.info;
        applyPrefs(this.info, this.info.prefs);
        if (darkBefore !== this.info.prefs.dark && this.info.reload_on_dark) {
            this._setDarkCookie(this.info.prefs.dark);
            window.location.reload();
        }
        return this.info;
    }

    _setDarkCookie(dark) {
        document.cookie = `color_scheme=${dark ? "dark" : "light"}; path=/; max-age=31536000; SameSite=Lax`;
    }

    toggleDark() {
        return this.save({ dark: !this.prefs.dark });
    }

    // ---------------------------------------------------------------- overlays

    closePanel() {
        if (this.panel) {
            this.panel.remove();
            this.panel = null;
            document.removeEventListener("keydown", this._onKeydown, true);
        }
    }

    _openPanel(title, body, { wide = false, footer = null, onClose = null } = {}) {
        this.closePanel();
        this.closeDrawer();
        const close = () => {
            if (onClose) {
                onClose();
            }
            this.closePanel();
        };
        const panel = h("div", { class: "o_axs_overlay", onClick: (ev) => ev.target === panel && close() },
            h("aside", { class: `o_axs_panel ${wide ? "o_axs_panel_wide" : ""}`, role: "dialog", "aria-label": title },
                h("header", { class: "o_axs_panel_header" },
                    h("h5", { class: "m-0", text: title }),
                    h("button", { class: "btn btn-link o_axs_close", title: _t("Close"), onClick: close },
                        icon("fa-times"))),
                h("div", { class: "o_axs_panel_body" }, body),
                footer ? h("footer", { class: "o_axs_panel_footer" }, footer) : null));
        panel._axsClose = close;
        document.body.append(panel);
        this.panel = panel;
        document.addEventListener("keydown", this._onKeydown, true);
        return panel;
    }

    _onKeydown(ev) {
        if (ev.key === "Escape") {
            if (this.drawer) {
                this.closeDrawer();
            } else if (this.panel) {
                this.panel._axsClose();
            }
            ev.stopPropagation();
        }
    }

    // ---------------------------------------------------------------- app icons

    appIcon(app, size = "") {
        const box = h("span", { class: `o_axs_app_icon ${size}` });
        const data = app.webIconData;
        if (data) {
            const src = data.startsWith("data:image") || data.startsWith("/") ? data
                : (data.startsWith("P") ? "data:image/svg+xml;base64," : "data:image/png;base64,") + data.replace(/\s/g, "");
            box.append(h("img", { src, alt: "" }));
        } else if (app.webIcon && typeof app.webIcon === "object" && app.webIcon.iconClass) {
            box.style.background = app.webIcon.backgroundColor || "";
            box.append(h("i", { class: `fa ${app.webIcon.iconClass}`, style: { color: app.webIcon.color || "" } }));
        } else {
            box.classList.add("o_axs_app_icon_letter");
            box.textContent = (app.name || "?").slice(0, 1).toUpperCase();
        }
        return box;
    }

    apps() {
        return this.menu.getApps();
    }

    selectMenu(menu) {
        this.closeDrawer();
        this.closePanel();
        return this.menu.selectMenu(menu);
    }

    // ---------------------------------------------------------------- app drawer

    closeDrawer() {
        if (this.drawer) {
            this.drawer.remove();
            this.drawer = null;
            document.removeEventListener("keydown", this._onKeydown, true);
        }
    }

    async openDrawer() {
        this.closePanel();
        if (this.drawer) {
            return this.closeDrawer();
        }
        if (this.prefs.drawer_group && !this.categories) {
            this.categories = await this.orm.call("ir.ui.menu", "axs_app_categories", []);
        }
        const search = h("input", {
            type: "search", class: "form-control o_axs_drawer_search", placeholder: _t("Search apps and menus..."),
            "aria-label": _t("Search apps and menus"),
        });
        const content = h("div", { class: "o_axs_drawer_content" });
        const drawer = h("div", { class: "o_axs_drawer", role: "dialog", "aria-label": _t("Apps") },
            h("div", { class: "o_axs_drawer_inner" },
                h("div", { class: "o_axs_drawer_top" },
                    h("div", { class: "o_axs_drawer_search_wrap" }, icon("fa-search"), search),
                    h("label", { class: "o_axs_drawer_group_toggle" },
                        h("input", {
                            type: "checkbox", checked: this.prefs.drawer_group,
                            onChange: async (ev) => {
                                await this.save({ drawer_group: ev.target.checked });
                                if (ev.target.checked && !this.categories) {
                                    this.categories = await this.orm.call("ir.ui.menu", "axs_app_categories", []);
                                }
                                render();
                            },
                        }),
                        h("span", { text: _t("By category") })),
                    h("button", { class: "btn o_axs_drawer_close", title: _t("Close"), onClick: () => this.closeDrawer() },
                        icon("fa-times"))),
                content));
        const render = () => {
            content.replaceChildren(...this._drawerContent(search.value.trim().toLowerCase()));
        };
        search.addEventListener("input", render);
        search.addEventListener("keydown", (ev) => {
            const items = [...content.querySelectorAll(".o_axs_drawer_item")];
            const index = items.indexOf(document.activeElement);
            if (ev.key === "Enter" && items.length) {
                ev.preventDefault();
                items[0].click();
            } else if (ev.key === "ArrowDown" && items.length) {
                ev.preventDefault();
                items[0].focus();
            }
            return index;
        });
        content.addEventListener("keydown", (ev) => {
            const items = [...content.querySelectorAll(".o_axs_drawer_item")];
            const index = items.indexOf(document.activeElement);
            const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ev.key];
            if (step && index >= 0) {
                ev.preventDefault();
                const next = items[index + step];
                (next || (step < 0 ? search : items[index])).focus();
            }
        });
        render();
        document.body.append(drawer);
        this.drawer = drawer;
        document.addEventListener("keydown", this._onKeydown, true);
        search.focus();
    }

    _appTile(app) {
        const favorite = this.prefs.favorites.includes(app.id);
        const star = h("button", {
            class: `o_axs_star ${favorite ? "o_axs_starred" : ""}`,
            title: favorite ? _t("Remove from favourites") : _t("Add to favourites"),
            onClick: async (ev) => {
                ev.stopPropagation();
                const favorites = await this.orm.call("res.users", "axs_theme_toggle_favorite", [app.id]);
                this.info.prefs.favorites = favorites;
                this.drawer.querySelector(".o_axs_drawer_search").dispatchEvent(new Event("input"));
                if (this.sidebar) {
                    this.renderSidebar();
                }
            },
        }, icon(favorite ? "fa-star" : "fa-star-o"));
        return h("div", { class: "o_axs_drawer_tile" },
            h("a", {
                href: `#menu_id=${app.id}`, class: "o_axs_drawer_item o_axs_drawer_app", "data-menu-id": app.id,
                onClick: (ev) => {
                    ev.preventDefault();
                    this.selectMenu(app);
                },
            }, this.appIcon(app, "o_axs_app_icon_lg"), h("span", { class: "o_axs_app_name", text: app.name })),
            star);
    }

    _drawerContent(query) {
        const apps = this.apps();
        const nodes = [];
        if (!query) {
            const favorites = this.prefs.favorites.map((id) => apps.find((a) => a.id === id)).filter(Boolean);
            if (favorites.length) {
                nodes.push(h("h6", { class: "o_axs_drawer_title", text: _t("Favourites") }),
                    h("div", { class: "o_axs_drawer_grid" }, favorites.map((app) => this._appTile(app))));
            }
            if (this.prefs.drawer_group && this.categories) {
                const groups = {};
                for (const app of apps) {
                    const name = this.categories[app.id] || _t("Other");
                    (groups[name] = groups[name] || []).push(app);
                }
                for (const name of Object.keys(groups).sort()) {
                    nodes.push(h("h6", { class: "o_axs_drawer_title", text: name }),
                        h("div", { class: "o_axs_drawer_grid" }, groups[name].map((app) => this._appTile(app))));
                }
            } else {
                if (favorites.length) {
                    nodes.push(h("h6", { class: "o_axs_drawer_title", text: _t("All apps") }));
                }
                nodes.push(h("div", { class: "o_axs_drawer_grid" }, apps.map((app) => this._appTile(app))));
            }
            return nodes;
        }
        const matchingApps = apps.filter((app) => app.name.toLowerCase().includes(query));
        if (matchingApps.length) {
            nodes.push(h("h6", { class: "o_axs_drawer_title", text: _t("Apps") }),
                h("div", { class: "o_axs_drawer_grid" }, matchingApps.map((app) => this._appTile(app))));
        }
        const results = this.menuSearch(query);
        if (results.length) {
            nodes.push(h("h6", { class: "o_axs_drawer_title", text: _t("Menus") }),
                h("div", { class: "o_axs_drawer_menus" }, results.map(({ menu, path, app }) => h("a", {
                    href: `#menu_id=${menu.id}`, class: "o_axs_drawer_item o_axs_drawer_menu",
                    onClick: (ev) => {
                        ev.preventDefault();
                        this.selectMenu(menu);
                    },
                }, this.appIcon(app, "o_axs_app_icon_sm"), h("span", { class: "o_axs_menu_path", text: path })))));
        }
        if (!nodes.length) {
            nodes.push(h("div", { class: "o_axs_empty" }, icon("fa-search fa-2x"),
                h("p", { text: _t("No app or menu matches your search.") })));
        }
        return nodes;
    }

    menuSearch(query) {
        const results = [];
        const walk = (menu, names, app) => {
            for (const childId of menu.children || []) {
                const child = this.menu.getMenu(childId);
                if (!child) {
                    continue;
                }
                const path = [...names, child.name];
                if (child.actionID && path.join(" ").toLowerCase().includes(query)) {
                    results.push({ menu: child, path: path.join(" / "), app });
                }
                walk(child, path, app);
            }
        };
        for (const app of this.apps()) {
            walk(app, [app.name], app);
        }
        return results.slice(0, 40);
    }

    // ---------------------------------------------------------------- sidebar

    mountSidebar() {
        if (!["sidebar", "mini"].includes(this.prefs.layout)) {
            this.sidebar?.remove();
            this.sidebar = null;
            return;
        }
        if (!this.sidebar) {
            this.sidebar = h("nav", { class: "o_axs_sidebar", "aria-label": _t("Apps") });
            document.body.prepend(this.sidebar);
            this._observeBrand();
        }
        this.renderSidebar();
    }

    renderSidebar() {
        const apps = this.apps();
        const favorites = this.prefs.favorites.map((id) => apps.find((a) => a.id === id)).filter(Boolean);
        const others = apps.filter((app) => !favorites.includes(app));
        const item = (app) => h("a", {
            href: `#menu_id=${app.id}`, class: "o_axs_sidebar_app", "data-menu-id": app.id, title: app.name,
            onClick: (ev) => {
                ev.preventDefault();
                this.selectMenu(app);
            },
        }, this.appIcon(app), h("span", { class: "o_axs_sidebar_label", text: app.name }));
        const pinned = this.prefs.sidebar_pinned;
        this.sidebar.replaceChildren(
            h("div", { class: "o_axs_sidebar_top" },
                h("button", { class: "o_axs_sidebar_btn", title: _t("All apps"), onClick: () => this.openDrawer() },
                    icon("fa-th"), h("span", { class: "o_axs_sidebar_label", text: _t("All apps") })),
                this.prefs.layout === "sidebar" ? h("button", {
                    class: "o_axs_sidebar_btn o_axs_sidebar_pin",
                    title: pinned ? _t("Collapse the sidebar") : _t("Expand the sidebar"),
                    onClick: () => this.save({ sidebar_pinned: !pinned }).then(() => this.renderSidebar()),
                }, icon(pinned ? "fa-angle-double-left" : "fa-angle-double-right")) : null),
            h("div", { class: "o_axs_sidebar_apps" },
                favorites.map(item),
                favorites.length ? h("hr", { class: "o_axs_sidebar_sep" }) : null,
                others.map(item)));
        this._markActive();
    }

    _markActive() {
        if (!this.sidebar) {
            return;
        }
        const current = this.menu.getCurrentApp && this.menu.getCurrentApp();
        for (const el of this.sidebar.querySelectorAll(".o_axs_sidebar_app")) {
            el.classList.toggle("active", Boolean(current) && Number(el.dataset.menuId) === current.id);
        }
    }

    _observeBrand() {
        // the brand in the top bar changes with the current app: follow it to highlight the app in the sidebar
        const observer = new MutationObserver(() => this._markActive());
        const start = () => {
            const navbar = document.querySelector(".o_main_navbar");
            if (navbar) {
                observer.observe(navbar, { childList: true, subtree: true, characterData: true });
                this._markActive();
            } else {
                setTimeout(start, 300);
            }
        };
        start();
    }

    // ---------------------------------------------------------------- title branding

    brandTitle() {
        const brand = this.info.brand_name;
        const titleEl = document.querySelector("title");
        if (!brand || !titleEl) {
            return;
        }
        const replace = () => {
            const next = document.title.replace(/\bOdoo\b/g, brand);
            if (next !== document.title) {
                document.title = next;
            }
        };
        new MutationObserver(replace).observe(titleEl, { childList: true, characterData: true, subtree: true });
        replace();
    }

    // ---------------------------------------------------------------- simple actions

    toggleFullscreen() {
        if (document.fullscreenElement) {
            document.exitFullscreen();
        } else {
            document.documentElement.requestFullscreen?.();
        }
    }

    zoom(step) {
        const levels = this.info.choices.zoom;
        const index = Math.min(levels.length - 1, Math.max(0, levels.indexOf(this.prefs.zoom) + step));
        return this.save({ zoom: levels[index] });
    }

    toggleDebug() {
        const url = new URL(window.location.href);
        if (url.searchParams.get("debug")) {
            url.searchParams.delete("debug");
        } else {
            url.searchParams.set("debug", "1");
        }
        window.location.href = url.toString();
    }

    greeting() {
        const hour = new Date().getHours();
        const part = hour < 12 ? _t("Good morning") : hour < 18 ? _t("Good afternoon") : _t("Good evening");
        return `${part}, ${(this.info.user_name || "").split(" ")[0]}`;
    }

    // ---------------------------------------------------------------- bookmarks

    async openBookmarks() {
        const list = h("div", { class: "o_axs_list" });
        const nameInput = h("input", {
            class: "form-control", placeholder: _t("Name of this page"),
            value: document.title.split(" - ")[0] || "", maxlength: "120",
        });
        const refresh = async () => {
            const bookmarks = await this.orm.call("axs.theme.bookmark", "axs_list", []);
            list.replaceChildren(...(bookmarks.length ? bookmarks.map((b) => h("div", { class: "o_axs_list_row" },
                h("a", { href: b.url, class: "o_axs_list_main", text: b.name, onClick: () => this.closePanel() }),
                h("button", {
                    class: "btn btn-link text-danger", title: _t("Delete"),
                    onClick: async () => {
                        await this.orm.unlink("axs.theme.bookmark", [b.id]);
                        refresh();
                    },
                }, icon("fa-trash-o")))) : [h("div", { class: "o_axs_empty" }, icon("fa-bookmark-o fa-2x"),
                h("p", { text: _t("No bookmark yet. Save the page you are on with the button above.") }))]));
        };
        const add = h("form", {
            class: "o_axs_inline_form",
            onSubmit: async (ev) => {
                ev.preventDefault();
                const url = window.location.pathname + window.location.search + window.location.hash;
                await this.orm.call("axs.theme.bookmark", "axs_add", [nameInput.value, url]);
                this.notification.add(_t("Page bookmarked"), { type: "success" });
                refresh();
            },
        }, nameInput, h("button", { class: "btn btn-primary", type: "submit" }, icon("fa-bookmark"), " ",
            _t("Bookmark this page")));
        this._openPanel(_t("Bookmarks"), [add, list]);
        await refresh();
    }

    // ---------------------------------------------------------------- to-do

    async openTodo() {
        const list = h("div", { class: "o_axs_list" });
        const text = h("input", { class: "form-control", placeholder: _t("Something to do"), maxlength: "200" });
        const due = h("input", { class: "form-control o_axs_date", type: "date", title: _t("Due date") });
        const refresh = async () => {
            const todos = await this.orm.call("axs.theme.todo", "axs_list", []);
            const open = todos.filter((t) => !t.done).length;
            const now = new Date();
            const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
            const counter = this.panel?.querySelector(".o_axs_todo_count");
            if (counter) {
                counter.textContent = String(open);
            }
            list.replaceChildren(...(todos.length ? todos.map((todo) => h("div", {
                class: `o_axs_list_row ${todo.done ? "o_axs_done" : ""}`,
            },
            h("input", {
                type: "checkbox", class: "form-check-input", checked: todo.done, title: _t("Done"),
                onChange: async (ev) => {
                    await this.orm.write("axs.theme.todo", [todo.id], { done: ev.target.checked });
                    refresh();
                },
            }),
            h("span", { class: "o_axs_list_main", text: todo.name }),
            todo.date_deadline ? h("span", {
                class: `badge ${!todo.done && todo.date_deadline < today ? "text-bg-danger o_axs_overdue" : "text-bg-light"}`,
                text: todo.date_deadline,
            }) : null,
            h("button", {
                class: "btn btn-link text-danger", title: _t("Delete"),
                onClick: async () => {
                    await this.orm.unlink("axs.theme.todo", [todo.id]);
                    refresh();
                },
            }, icon("fa-trash-o")))) : [h("div", { class: "o_axs_empty" }, icon("fa-check-square-o fa-2x"),
                h("p", { text: _t("Nothing to do. Add your first task above.") }))]));
        };
        const add = h("form", {
            class: "o_axs_inline_form",
            onSubmit: async (ev) => {
                ev.preventDefault();
                if (!text.value.trim()) {
                    return;
                }
                await this.orm.create("axs.theme.todo", [{ name: text.value.trim(), date_deadline: due.value || false }]);
                text.value = "";
                due.value = "";
                refresh();
            },
        }, text, due, h("button", { class: "btn btn-primary", type: "submit", title: _t("Add") }, icon("fa-plus")));
        this._openPanel(_t("To-do"), [h("p", { class: "text-muted small" }, _t("Open tasks: "),
            h("strong", { class: "o_axs_todo_count", text: "0" })), add, list]);
        await refresh();
    }

    // ---------------------------------------------------------------- quick menu

    async openQuick() {
        const languages = await this.orm.call("res.users", "axs_theme_languages", []);
        const current = session.user_context?.lang;
        const button = (label, iconName, onClick) => h("button", { class: "o_axs_quick_btn", onClick },
            icon(iconName), h("span", { text: label }));
        const body = [
            h("div", { class: "o_axs_quick_grid" },
                button(this.prefs.dark ? _t("Light mode") : _t("Dark mode"),
                    this.prefs.dark ? "fa-sun-o" : "fa-moon-o", () => this.toggleDark()),
                button(_t("Full screen"), "fa-arrows-alt", () => this.toggleFullscreen()),
                button(_t("Zoom in"), "fa-search-plus", () => this.zoom(1)),
                button(_t("Zoom out"), "fa-search-minus", () => this.zoom(-1)),
                button(_t("Refresh"), "fa-refresh", () => window.location.reload()),
                button(new URL(window.location.href).searchParams.get("debug") ? _t("Leave debug mode")
                    : _t("Debug mode"), "fa-bug", () => this.toggleDebug()),
                button(_t("Bookmarks"), "fa-bookmark", () => this.openBookmarks()),
                button(_t("To-do"), "fa-check-square-o", () => this.openTodo()),
                button(_t("Theme"), "fa-paint-brush", () => this.openCustomizer())),
            h("h6", { class: "o_axs_section_title", text: _t("Language") }),
            h("div", { class: "o_axs_list" }, languages.map((lang) => h("button", {
                class: `o_axs_list_row o_axs_list_btn ${lang.code === current ? "active" : ""}`,
                onClick: async () => {
                    await this.orm.call("res.users", "axs_theme_set_language", [lang.code]);
                    window.location.reload();
                },
            }, h("span", { class: "o_axs_list_main", text: lang.name }),
            lang.code === current ? icon("fa-check text-success") : null))),
        ];
        this._openPanel(_t("Quick settings"), body);
    }

    // ---------------------------------------------------------------- customizer

    openCustomizer(scope = "user") {
        const info = this.info;
        const canCompany = info.is_admin;
        if (scope === "company" && !canCompany) {
            scope = "user";
        }
        const original = { ...info.prefs };
        let draft = scope === "company" ? { ...info.company_prefs, favorites: info.prefs.favorites } : { ...info.prefs };
        const personalOnly = scope === "user" && !info.can_customise;
        const preview = () => applyPrefs(info, scope === "company" ? { ...draft, dark: original.dark } : draft);
        const set = (key, value) => {
            draft[key] = value;
            preview();
            render();
        };
        const body = h("div", { class: "o_axs_customizer" });
        const option = (key, value, label, extra = null) => h("button", {
            class: `o_axs_choice ${draft[key] === value ? "active" : ""}`, type: "button", "data-key": key,
            "data-value": value, onClick: () => set(key, value),
        }, extra, h("span", { text: label }));
        const select = (key, labels) => h("select", {
            class: "form-select form-select-sm", "data-key": key, onChange: (ev) => set(key, ev.target.value),
        }, info.choices[key].map((value) => h("option", { value, selected: draft[key] === value, text: labels[value] || value })));
        const toggle = (key, label) => h("label", { class: "o_axs_toggle" },
            h("input", { type: "checkbox", class: "form-check-input", checked: draft[key], "data-key": key,
                onChange: (ev) => set(key, ev.target.checked) }),
            h("span", { text: label }));
        const section = (title, ...children) => h("section", { class: "o_axs_section" },
            h("h6", { class: "o_axs_section_title", text: title }), ...children);
        const colorInput = (key) => h("input", {
            type: "color", class: "form-control form-control-color", value: draft[key], "data-key": key,
            onChange: (ev) => set(key, ev.target.value),
        });
        const L = (labels) => Object.fromEntries(Object.entries(labels).map(([k, v]) => [k, _t(v)]));

        const render = () => {
            const children = [];
            if (canCompany) {
                children.push(h("div", { class: "o_axs_scope btn-group w-100", role: "group" },
                    ["user", "company"].map((value) => h("button", {
                        class: `btn btn-sm ${scope === value ? "btn-primary" : "btn-outline-secondary"}`,
                        type: "button",
                        onClick: () => {
                            this.closePanel();
                            applyPrefs(info, original);
                            this.openCustomizer(value);
                        },
                    }, value === "user" ? _t("My theme") : _t("Company theme")))));
            }
            if (personalOnly) {
                children.push(h("div", { class: "alert alert-info small", text: _t(
                    "Your company sets the theme. You can still choose dark mode, zoom and the sidebar.") }));
            } else {
                children.push(
                    section(_t("Layout"), h("div", { class: "o_axs_choices o_axs_choices_3" },
                        option("layout", "classic", _t("Top menu"), h("span", { class: "o_axs_layout_thumb o_axs_thumb_classic" })),
                        option("layout", "sidebar", _t("Sidebar"), h("span", { class: "o_axs_layout_thumb o_axs_thumb_sidebar" })),
                        option("layout", "mini", _t("Mini sidebar"), h("span", { class: "o_axs_layout_thumb o_axs_thumb_mini" })))),
                    section(_t("Colours"), h("div", { class: "o_axs_swatches" },
                        Object.entries(info.palettes).map(([name, [label, primary, navbar]]) => h("button", {
                            class: `o_axs_swatch ${draft.palette === name ? "active" : ""}`, type: "button", title: _t(label),
                            "data-key": "palette", "data-value": name, onClick: () => set("palette", name),
                            style: { background: `linear-gradient(135deg, ${navbar} 0 50%, ${primary} 50% 100%)` },
                        })),
                        h("button", {
                            class: `o_axs_swatch o_axs_swatch_custom ${draft.palette === "custom" ? "active" : ""}`,
                            type: "button", title: _t("Custom"), onClick: () => set("palette", "custom"),
                        }, icon("fa-eyedropper"))),
                    draft.palette === "custom" ? h("div", { class: "o_axs_color_row" },
                        h("label", {}, h("span", { text: _t("Main colour") }), colorInput("primary_color")),
                        h("label", {}, h("span", { text: _t("Top bar") }), colorInput("navbar_color"))) : null),
                    section(_t("App drawer"), h("div", { class: "o_axs_swatches" },
                        Object.entries(info.drawers).map(([name, [label, css]]) => h("button", {
                            class: `o_axs_swatch ${draft.drawer === name ? "active" : ""}`, type: "button", title: _t(label),
                            "data-key": "drawer", "data-value": name, onClick: () => set("drawer", name), style: { background: css },
                        })),
                        h("button", {
                            class: `o_axs_swatch o_axs_swatch_custom ${draft.drawer === "custom" ? "active" : ""}`,
                            type: "button", title: _t("Custom"), "data-key": "drawer", "data-value": "custom", onClick: () => set("drawer", "custom"),
                        }, icon("fa-eyedropper")),
                        info.has_drawer_image ? h("button", {
                            class: `o_axs_swatch o_axs_swatch_custom ${draft.drawer === "image" ? "active" : ""}`,
                            type: "button", title: _t("Company image"), "data-key": "drawer", "data-value": "image", onClick: () => set("drawer", "image"),
                        }, icon("fa-picture-o")) : null),
                    draft.drawer === "custom" ? h("div", { class: "o_axs_color_row" },
                        h("label", {}, h("span", { text: _t("Drawer colour") }), colorInput("drawer_color"))) : null,
                    h("div", { class: "o_axs_choices o_axs_choices_4" },
                        ["rounded", "square", "circle", "plain"].map((value) => option("icon_shape", value,
                            L({ rounded: "Rounded", square: "Square", circle: "Circle", plain: "Plain" })[value],
                            h("span", { class: `o_axs_shape_thumb o_axs_shape_${value}` }))))),
                    section(_t("Text"),
                        h("label", { class: "o_axs_field" }, h("span", { text: _t("Font") }),
                            select("font", Object.fromEntries(Object.entries(info.fonts).map(([k, v]) => [k, _t(v)])))),
                        h("label", { class: "o_axs_field" }, h("span", { text: _t("Size") }),
                            select("font_size", L({ small: "Small", normal: "Normal", large: "Large" })))),
                    section(_t("Forms"),
                        h("label", { class: "o_axs_field" }, h("span", { text: _t("Inputs") }),
                            select("input_style", L({ default: "Odoo", underline: "Underline", filled: "Filled", rounded: "Rounded" }))),
                        h("label", { class: "o_axs_field" }, h("span", { text: _t("Checkboxes") }),
                            select("checkbox_style", L({ default: "Odoo", rounded: "Rounded", circle: "Circle", square: "Square" }))),
                        h("label", { class: "o_axs_field" }, h("span", { text: _t("Radio buttons") }),
                            select("radio_style", L({ default: "Odoo", filled: "Filled", ring: "Ring", square: "Square" }))),
                        h("label", { class: "o_axs_field" }, h("span", { text: _t("Separators") }),
                            select("separator_style", L({ default: "Odoo", line: "Line", dashed: "Dashed", tinted: "Tinted" }))),
                        h("label", { class: "o_axs_field" }, h("span", { text: _t("Tabs") }),
                            select("tab_style", L({ default: "Odoo", pills: "Pills", underline: "Underline", boxed: "Boxed" }))),
                        h("label", { class: "o_axs_field" }, h("span", { text: _t("Chatter") }),
                            select("chatter", L({ auto: "Beside the form (wide screens)", bottom: "Below the form" })))),
                    section(_t("Lists"),
                        h("label", { class: "o_axs_field" }, h("span", { text: _t("Density") }),
                            select("list_density", L({ comfortable: "Comfortable", compact: "Compact" }))),
                        toggle("list_striped", _t("Striped rows")),
                        toggle("sticky_list", _t("Sticky header and totals"))),
                    section(_t("Motion"),
                        h("label", { class: "o_axs_field" }, h("span", { text: _t("Dialogs") }),
                            select("popup_anim", L({ none: "No animation", fade: "Fade", zoom: "Zoom", slide: "Slide" }))),
                        h("label", { class: "o_axs_field" }, h("span", { text: _t("Loading indicator") }),
                            select("loader", L({ default: "Odoo", spinner: "Spinner", dots: "Dots", bars: "Bars",
                                pulse: "Pulse", ring: "Ring", dual: "Dual ring", wave: "Wave", square: "Square",
                                bounce: "Bounce", progress: "Progress bar" })))));
            }
            if (scope === "user") {
                children.push(section(_t("Personal"),
                    toggle("dark", _t("Dark mode")),
                    h("label", { class: "o_axs_field" }, h("span", { text: _t("Zoom") }),
                        select("zoom", { 90: "90%", 100: "100%", 110: "110%", 120: "120%" })),
                    toggle("greeting", _t("Greeting in the top bar")),
                    toggle("report_preview", _t("Preview PDF reports before downloading")),
                    toggle("drawer_group", _t("Group apps by category"))));
            }
            body.replaceChildren(...children);
        };
        render();
        preview();
        const footer = [
            scope === "user" && info.own_keys.length ? h("button", {
                class: "btn btn-link", type: "button",
                onClick: async () => {
                    this.info = Object.assign(this.info, await this.orm.call("res.users", "axs_theme_reset", []));
                    applyPrefs(this.info, this.info.prefs);
                    this.closePanel();
                    this.notification.add(_t("Back to the company theme."), { type: "info" });
                    this.mountSidebar();
                },
            }, _t("Use the company theme")) : h("span"),
            h("button", {
                class: "btn btn-primary o_axs_save", type: "button",
                onClick: async () => {
                    const values = { ...draft };
                    delete values.favorites;
                    await this.save(values, scope);
                    this.panel = null;
                    document.querySelector(".o_axs_overlay")?.remove();
                    this.notification.add(scope === "company" ? _t("Company theme saved.") : _t("Theme saved."),
                        { type: "success" });
                    this.mountSidebar();
                },
            }, _t("Save")),
        ];
        this._openPanel(scope === "company" ? _t("Company theme") : _t("Theme"), body, {
            wide: true, footer, onClose: () => applyPrefs(info, original),
        });
    }

    // ---------------------------------------------------------------- report preview

    previewReport(url, title) {
        this._openPanel(title || _t("Report"), h("iframe", { class: "o_axs_report_frame", src: url, title: title || "Report" }),
            { wide: true });
        this.panel.querySelector(".o_axs_panel").classList.add("o_axs_panel_report");
    }
}
