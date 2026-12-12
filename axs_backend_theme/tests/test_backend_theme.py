import base64
import io
import json

from odoo.exceptions import AccessError, UserError, ValidationError
from odoo.release import version_info
from odoo.tests import HttpCase, tagged

from ..models import theme_options

MAJOR = version_info[0]
PNG = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==')


@tagged('post_install', '-at_install', 'axs_backend_theme')
class TestBackendTheme(HttpCase):

    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.company = cls.env.company
        cls.company.write({'axs_theme_prefs': False, 'axs_theme_allow_user': True, 'axs_brand_name': False,
                           'axs_login_style': 'card', 'axs_login_image': False, 'axs_drawer_image': False})
        cls.admin = cls.env.ref('base.user_admin')
        cls.admin.axs_theme_prefs = False
        groups = 'group_ids' if MAJOR >= 19 else 'groups_id'
        cls.user = cls.env['res.users'].create({
            'name': 'Theme Tester', 'login': 'axs_theme_tester', 'password': 'axs_theme_tester_pw',
            'email': 'tester@example.com', groups: [(6, 0, [cls.env.ref('base.group_user').id])]})
        cls.other = cls.env['res.users'].create({
            'name': 'Other Tester', 'login': 'axs_theme_other', 'password': 'axs_theme_other_pw',
            groups: [(6, 0, [cls.env.ref('base.group_user').id])]})

    def as_user(self, user=None):
        return self.env['res.users'].with_user(user or self.user)

    # ------------------------------------------------------------------ options

    def test_sanitize(self):
        clean = theme_options.sanitize({
            'layout': 'sidebar', 'palette': 'nope', 'primary_color': '#12AB34', 'navbar_color': 'red',
            'dark': 1, 'zoom': 110, 'favorites': [3, '4', 'x'], 'unknown': 'value', 'loader': 'dots'})
        self.assertEqual(clean, {'layout': 'sidebar', 'primary_color': '#12ab34', 'dark': True, 'zoom': '110',
                                 'favorites': [3, 4], 'loader': 'dots'})

    def test_head_values(self):
        prefs = dict(theme_options.DEFAULTS, layout='sidebar', palette='custom', primary_color='#ffcc00',
                     navbar_color='#101010', drawer='mist', dark=True, font='inter', zoom='120', sidebar_pinned=True)
        head = theme_options.head_values(prefs, drawer_image_url=None, sidebar_image_url='/img.png')
        classes = head['classes'].split()
        for cls in ('o_axs_theme', 'o_axs_layout_sidebar', 'o_axs_dark', 'o_axs_pinned', 'o_axs_navbar_dark',
                    'o_axs_drawer_light', 'o_axs_font_inter', 'o_axs_sticky'):
            self.assertIn(cls, classes)
        self.assertIn('--axs-primary: #ffcc00', head['style'])
        self.assertIn('--axs-on-primary: #1f2328', head['style'], 'dark text on a light colour')
        self.assertIn('--axs-on-navbar: #ffffff', head['style'])
        self.assertIn("--axs-font: 'Inter'", head['style'])
        self.assertIn('--axs-zoom: 1.2', head['style'])
        self.assertIn("--axs-sidebar-image: url('/img.png')", head['style'])
        self.assertEqual(head['theme_color'], '#101010')
        image = theme_options.head_values(dict(prefs, drawer='image'), drawer_image_url='/web/image/x')
        self.assertIn("url('/web/image/x')", image['style'])

    # ------------------------------------------------------------------ preferences and access

    def test_company_and_user_theme(self):
        Users = self.as_user()
        info = Users.axs_theme_info()
        self.assertEqual(info['prefs']['layout'], 'classic')
        self.assertTrue(info['can_customise'])
        self.assertFalse(info['is_admin'])
        with self.assertRaises(AccessError):
            Users.axs_theme_save({'palette': 'ocean'}, 'company')
        self.env['res.users'].with_user(self.admin).axs_theme_save({'palette': 'ocean', 'layout': 'mini'}, 'company')
        self.assertEqual(json.loads(self.company.axs_theme_prefs)['palette'], 'ocean')
        self.assertEqual(Users.axs_theme_info()['prefs']['palette'], 'ocean')
        info = Users.axs_theme_save({'palette': 'ruby', 'dark': True, 'bogus': 1})
        self.assertEqual(info['prefs']['palette'], 'ruby')
        self.assertEqual(info['prefs']['layout'], 'mini', 'not chosen by the user: company value')
        self.assertEqual(sorted(info['own_keys']), ['dark', 'palette'])
        # the company stops personal themes: only personal choices stay
        self.company.axs_theme_allow_user = False
        info = Users.axs_theme_info()
        self.assertEqual(info['prefs']['palette'], 'ocean')
        self.assertTrue(info['prefs']['dark'])
        self.assertFalse(info['can_customise'])
        with self.assertRaises(UserError):
            Users.axs_theme_save({'palette': 'emerald'})
        info = Users.axs_theme_save({'palette': 'emerald', 'zoom': '110'})
        self.assertEqual(info['prefs']['zoom'], '110')
        self.assertEqual(info['prefs']['palette'], 'ocean')
        # reset keeps the favourites
        self.company.axs_theme_allow_user = True
        Users.axs_theme_toggle_favorite(5)
        info = Users.axs_theme_reset()
        self.assertEqual(info['prefs']['favorites'], [5])
        self.assertEqual(info['prefs']['palette'], 'ocean')
        self.assertFalse(info['prefs']['dark'])

    def test_favorites_languages_categories(self):
        Users = self.as_user()
        self.assertEqual(Users.axs_theme_toggle_favorite(7), [7])
        self.assertEqual(Users.axs_theme_toggle_favorite(9), [7, 9])
        self.assertEqual(Users.axs_theme_toggle_favorite(7), [9])
        languages = Users.axs_theme_languages()
        self.assertIn('en_US', [lang['code'] for lang in languages])
        with self.assertRaises(UserError):
            Users.axs_theme_set_language('xx_XX')
        Users.axs_theme_set_language('en_US')
        categories = self.env['ir.ui.menu'].with_user(self.admin).axs_app_categories()
        settings = self.env.ref('base.menu_administration')
        self.assertIn(settings.id, categories)
        user_categories = self.env['ir.ui.menu'].with_user(self.user).axs_app_categories()
        self.assertNotIn(settings.id, user_categories, 'only the apps the user can open')
        self.assertTrue(all(isinstance(name, str) and name for name in categories.values()))

    def test_bookmarks_and_todos_are_private(self):
        Bookmark = self.env['axs.theme.bookmark']
        mine = Bookmark.with_user(self.user).axs_add('My contacts', '/odoo/contacts?view_type=list')
        Bookmark.with_user(self.other).axs_add('Other page', '/odoo/settings')
        self.assertEqual([b['name'] for b in Bookmark.with_user(self.user).axs_list()], ['My contacts'])
        self.assertEqual(mine['url'], '/odoo/contacts?view_type=list')
        self.assertFalse(Bookmark.with_user(self.user).search([('name', '=', 'Other page')]))
        for url in ('https://evil.example.com/', '//evil.example.com', 'javascript:alert(1)'):
            with self.assertRaises(ValidationError):
                Bookmark.with_user(self.user).axs_add('Bad', url)
        Todo = self.env['axs.theme.todo']
        Todo.with_user(self.user).create({'name': 'Call the bank'})
        Todo.with_user(self.other).create({'name': 'Secret task'})
        self.assertEqual([t['name'] for t in Todo.with_user(self.user).axs_list()], ['Call the bank'])
        other_todo = Todo.search([('name', '=', 'Secret task')])
        with self.assertRaises(AccessError):
            other_todo.with_user(self.user).write({'done': True})

    def test_app_icon_restore(self):
        app = self.env['ir.ui.menu'].search([('parent_id', '=', False), ('web_icon', '!=', False)], limit=1)
        def content(value):
            return value.content if hasattr(value, 'content') else base64.b64decode(value)
        original = content(app.web_icon_data)
        app.web_icon_data = base64.b64encode(PNG).decode()
        self.assertEqual(content(app.web_icon_data), PNG)
        app.action_axs_restore_icon()
        self.assertEqual(content(app.web_icon_data), original)

    def test_settings(self):
        settings = self.env['res.config.settings'].create({
            'axs_brand_name': 'Acme ERP', 'axs_login_style': 'split', 'axs_login_color': '#123456',
            'axs_theme_allow_user': False, 'axs_login_tagline': 'Work, simplified'})
        settings.execute()
        self.assertEqual(self.company.axs_brand_name, 'Acme ERP')
        self.assertEqual(self.company.axs_login_style, 'split')
        with self.assertRaises(ValidationError):
            self.company.axs_login_color = 'red; background: url(x)'
        action = settings.action_axs_open_customizer()
        self.assertEqual(action['tag'], 'axs_theme_customizer')

    # ------------------------------------------------------------------ pages

    def _web_page(self):
        return self.url_open('/web').text

    def test_webclient_page(self):
        self.env['res.users'].with_user(self.admin).axs_theme_save(
            {'layout': 'sidebar', 'palette': 'emerald', 'font': 'poppins'}, 'company')
        self.authenticate('axs_theme_tester', 'axs_theme_tester_pw')
        page = self._web_page()
        self.assertIn('o_axs_theme o_axs_layout_sidebar', page)
        self.assertIn('o_axs_font_poppins', page)
        self.assertIn('content="#0f3d31"', page, 'top bar colour of the palette as the theme colour')
        self.assertNotIn('assets_web_dark', page)
        info = self.make_jsonrpc_request('/web/session/get_session_info', {}) if hasattr(self, 'make_jsonrpc_request') \
            else None
        if info is not None:
            self.assertEqual(info['axs_theme']['prefs']['layout'], 'sidebar')
        self.env['res.users'].with_user(self.user).axs_theme_save({'dark': True})
        page = self._web_page()
        self.assertIn('o_axs_dark', page)
        if MAJOR >= 17:
            self.assertIn('assets_web_dark', page, 'the dark style sheets of Odoo are loaded')

    def test_login_page(self):
        self.company.write({'axs_login_style': 'split', 'axs_login_color': '#204060', 'axs_brand_name': 'Acme ERP',
                            'axs_login_tagline': 'Work, simplified', 'axs_login_image': base64.b64encode(PNG).decode()})
        page = self.url_open('/web/login').text
        self.assertIn('o_axs_login o_axs_login_split', page)
        self.assertIn('--axs-login-bg: #204060;', page)
        self.assertIn('/axs_backend_theme/login_image/%s' % self.company.id, page)
        self.assertIn('Work, simplified', page)
        self.assertIn('Powered by <span>Acme ERP</span>', page)
        image = self.url_open('/axs_backend_theme/login_image/%s' % self.company.id)
        self.assertEqual(image.status_code, 200)
        self.assertEqual(image.headers['Content-Type'], 'image/png')
        self.company.write({'axs_login_style': 'default', 'axs_brand_name': False, 'axs_login_image': False})
        page = self.url_open('/web/login').text
        self.assertNotIn('o_axs_login', page)
        self.assertIn('Powered by <span>Odoo</span>', page)
        self.assertEqual(self.url_open('/axs_backend_theme/login_image/%s' % self.company.id).status_code, 404)
