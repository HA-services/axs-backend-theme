{
    'name': 'AXSync Backend Theme Pro',
    'version': '16.0.1.0.0',
    'summary': 'Modern backend theme: colour palettes, dark mode, sidebar and app drawer layouts, fonts, form and '
               'list styles, bookmarks, to-do, quick settings, login page designs and branding',
    'description': 'Backend theme by AXSync.',
    'category': 'Themes/Backend',
    'author': 'AXSync',
    'website': 'https://axsync.com',
    'support': 'hunain@axsync.com',
    'license': 'OPL-1',
    'price': 110.0,
    'currency': 'USD',
    'depends': ['web', 'base_setup'],
    'data': [
        'security/security.xml',
        'security/ir.model.access.csv',
        'views/webclient_templates.xml',
        'views/settings_views.xml',
    ],
    'assets': {
        'web.assets_backend': [
            'axs_backend_theme/static/src/scss/fonts.scss',
            'axs_backend_theme/static/src/scss/theme.scss',
            'axs_backend_theme/static/src/scss/styles.scss',
            'axs_backend_theme/static/src/scss/dark.scss',
            'axs_backend_theme/static/src/js/theme_core.js',
            'axs_backend_theme/static/src/js/theme_service.js',
            'axs_backend_theme/static/src/js/systray.js',
            'axs_backend_theme/static/src/xml/systray.xml',
        ],
        'web.assets_frontend': [
            'axs_backend_theme/static/src/scss/login.scss',
        ],
    },
    'images': ['static/description/banner.png'],
    'installable': True,
    'application': True,
}
