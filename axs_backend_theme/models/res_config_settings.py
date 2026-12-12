from odoo import api, fields, models


class ResConfigSettings(models.TransientModel):
    _inherit = 'res.config.settings'

    axs_theme_allow_user = fields.Boolean(related='company_id.axs_theme_allow_user', readonly=False)
    axs_brand_name = fields.Char(related='company_id.axs_brand_name', readonly=False)
    axs_login_style = fields.Selection(related='company_id.axs_login_style', readonly=False)
    axs_login_color = fields.Char(related='company_id.axs_login_color', readonly=False)
    axs_login_image = fields.Image(related='company_id.axs_login_image', readonly=False)
    axs_login_tagline = fields.Char(related='company_id.axs_login_tagline', readonly=False)
    axs_drawer_image = fields.Image(related='company_id.axs_drawer_image', readonly=False)
    axs_sidebar_image = fields.Image(related='company_id.axs_sidebar_image', readonly=False)
    axs_web_app_name = fields.Char('Installable App Name', config_parameter='web.web_app_name',
                                   help='Name of the app when Odoo is installed from the browser.')

    def action_axs_open_customizer(self):
        return {'type': 'ir.actions.client', 'tag': 'axs_theme_customizer', 'params': {'scope': 'company'}}
