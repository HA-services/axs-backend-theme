/** @odoo-module **/
import { Component } from "@odoo/owl";
import { registry } from "@web/core/registry";
import { useService } from "@web/core/utils/hooks";

export class AxsThemeSystray extends Component {
    static template = "axs_backend_theme.Systray";

    setup() {
        this.theme = useService("axs_theme");
        this.greetingText = this.theme && this.theme.prefs.greeting ? this.theme.greeting() : "";
        this.dark = Boolean(this.theme && this.theme.prefs.dark);
    }

    openDrawer() {
        this.theme.openDrawer();
    }

    toggleDark() {
        this.theme.toggleDark();
    }

    openBookmarks() {
        this.theme.openBookmarks();
    }

    openTodo() {
        this.theme.openTodo();
    }

    openQuick() {
        this.theme.openQuick();
    }

    openCustomizer() {
        this.theme.openCustomizer();
    }
}

registry.category("systray").add("axs_theme", { Component: AxsThemeSystray }, { sequence: 1 });
