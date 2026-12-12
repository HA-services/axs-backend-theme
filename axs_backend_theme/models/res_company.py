import json

from odoo import _, api, fields, models
from odoo.exceptions import ValidationError

from . import theme_options

LOGIN_STYLES = [
    ('default', 'Odoo default'),
    ('card', 'Centred card'),
    ('split', 'Split with image'),
    ('background', 'Full background'),
    ('minimal', 'Minimal'),
]


class ResCompany(models.Model):
    _inherit = 'res.company'

    axs_theme_prefs = fields.Text('Theme Preferences', help='Company theme, stored as JSON.')
    axs_theme_allow_user = fields.Boolean(
        'Users Can Customise the Theme', default=True,
        help='When unticked, every user sees the company theme. Dark mode, zoom, favourite apps and the sidebar '
             'state stay personal.')
    axs_brand_name = fields.Char('Brand Name', help='Replaces "Odoo" in the browser tab title and on the login page.')
    axs_login_style = fields.Selection(LOGIN_STYLES, 'Login Page Design', default='card', required=True)
    axs_login_color = fields.Char('Login Background Colour', default='#2b1a3d')
    axs_login_image = fields.Image('Login Image', max_width=1920, max_height=1920)
    axs_login_tagline = fields.Char('Login Tagline', translate=True)
    axs_drawer_image = fields.Image('App Drawer Image', max_width=1920, max_height=1920)
    axs_sidebar_image = fields.Image('Sidebar Image', max_width=600, max_height=1600)

    def _axs_company_prefs(self):
        self.ensure_one()
        try:
            stored = json.loads(self.axs_theme_prefs or '{}')
        except ValueError:
            stored = {}
        prefs = dict(theme_options.DEFAULTS)
        prefs.update(theme_options.sanitize(stored))
        return prefs

    def _axs_image_url(self, field):
        self.ensure_one()
        if not self[field]:
            return None
        unique = fields.Datetime.to_string(self.write_date).replace(' ', '').replace(':', '').replace('-', '')
        return '/web/image/res.company/%s/%s?unique=%s' % (self.id, field, unique)

    @api.constrains('axs_login_color')
    def _check_axs_login_color(self):
        for company in self:
            if company.axs_login_color and not theme_options.HEX.match(company.axs_login_color):
                raise ValidationError(_('Enter the login background colour as #RRGGBB.'))

    def _axs_login_style_attr(self):
        """Inline style of the login page: validated colour and the image route."""
        self.ensure_one()
        color = self.axs_login_color if self.axs_login_color and theme_options.HEX.match(self.axs_login_color) \
            else '#2b1a3d'
        style = '--axs-login-bg: %s;' % color
        if self.axs_login_image:
            unique = fields.Datetime.to_string(self.write_date).replace(' ', '').replace(':', '').replace('-', '')
            style += " --axs-login-image: url('/axs_backend_theme/login_image/%s?unique=%s');" % (self.id, unique)
        return style
