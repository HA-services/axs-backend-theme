import base64

from odoo import http
from odoo.http import request


class AxsThemeController(http.Controller):

    @http.route('/axs_backend_theme/login_image/<int:company_id>', type='http', auth='public', methods=['GET'])
    def login_image(self, company_id, **kwargs):
        """The login page image, readable before signing in."""
        company = request.env['res.company'].sudo().browse(company_id).exists()
        if not company or not company.axs_login_image:
            return request.not_found()
        data = company.axs_login_image
        content = data.content if hasattr(data, 'content') else base64.b64decode(data)
        mimetype = 'image/png' if content[:4] == b'\x89PNG' else 'image/jpeg' if content[:2] == b'\xff\xd8' \
            else 'image/webp' if content[8:12] == b'WEBP' else 'image/gif' if content[:3] == b'GIF' else None
        if not mimetype:
            return request.not_found()
        return request.make_response(content, headers=[
            ('Content-Type', mimetype), ('Cache-Control', 'public, max-age=86400')])
