/** @odoo-module **/
import { registry } from "@web/core/registry";
import { session } from "@web/session";
import { ThemeController } from "./theme_core";

export const axsThemeService = {
    dependencies: ["orm", "menu", "notification"],
    start(env, services) {
        if (!session.axs_theme) {
            return null;
        }
        const controller = new ThemeController(env, services);
        controller.brandTitle();
        const mount = () => (document.body ? controller.mountSidebar() : setTimeout(mount, 50));
        mount();
        return controller;
    },
};

registry.category("services").add("axs_theme", axsThemeService);

// PDF reports opened in a preview dialog, when the user chose it
registry.category("ir.actions.report handlers").add("axs_report_preview", async (action, options, env) => {
    const theme = env.services.axs_theme;
    if (!theme || !theme.prefs.report_preview || action.report_type !== "qweb-pdf") {
        return false;
    }
    if (action.data && Object.keys(action.data).length) {
        return false; // reports built from a wizard keep the standard download
    }
    const ids = (action.context && action.context.active_ids) || [];
    if (!ids.length) {
        return false;
    }
    theme.previewReport(`/report/pdf/${action.report_name}/${ids.join(",")}`, action.name);
    return true;
});

// opened from the settings: the customizer, for the company theme
registry.category("actions").add("axs_theme_customizer", (env, action) => {
    const theme = env.services.axs_theme;
    if (theme) {
        theme.openCustomizer((action.params && action.params.scope) || "user");
    }
});
