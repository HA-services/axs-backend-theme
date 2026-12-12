from odoo import _, api, fields, models
from odoo.exceptions import ValidationError


class AxsThemeBookmark(models.Model):
    _name = 'axs.theme.bookmark'
    _description = 'Theme Bookmark'
    _order = 'sequence, id'

    name = fields.Char(required=True)
    url = fields.Char(required=True)
    sequence = fields.Integer(default=10)
    user_id = fields.Many2one('res.users', required=True, default=lambda self: self.env.user, index=True,
                              ondelete='cascade')

    @api.constrains('url')
    def _check_url(self):
        for bookmark in self:
            # only pages of this database: no external or protocol-relative links
            if not bookmark.url.startswith('/') or bookmark.url.startswith('//'):
                raise ValidationError(_('A bookmark must be a page of this database.'))

    @api.model
    def axs_add(self, name, url):
        return self.create({'name': (name or url)[:120], 'url': url}).read(['name', 'url'])[0]

    @api.model
    def axs_list(self):
        return self.search([('user_id', '=', self.env.uid)]).read(['name', 'url'])
