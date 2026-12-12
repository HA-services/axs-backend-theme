from odoo import api, fields, models


class AxsThemeTodo(models.Model):
    _name = 'axs.theme.todo'
    _description = 'Theme To-do'
    _order = 'done, sequence, id desc'

    name = fields.Char(required=True)
    done = fields.Boolean()
    date_deadline = fields.Date('Due')
    sequence = fields.Integer(default=10)
    user_id = fields.Many2one('res.users', required=True, default=lambda self: self.env.user, index=True,
                              ondelete='cascade')

    @api.model
    def axs_list(self):
        return self.search([('user_id', '=', self.env.uid)], limit=100).read(['name', 'done', 'date_deadline'])
