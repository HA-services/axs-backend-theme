"""Theme options: allowed values, defaults and the palettes. Shared by the server and sent to the web client."""
import re

PALETTES = {
    # name: (label, primary colour, top bar colour)
    'plum': ('Plum', '#71639e', '#71639e'),
    'ocean': ('Ocean', '#1f6fb2', '#14324d'),
    'emerald': ('Emerald', '#13855f', '#0f3d31'),
    'sunset': ('Sunset', '#d9622b', '#3a2420'),
    'ruby': ('Ruby', '#c0344d', '#36141b'),
    'slate': ('Slate', '#4a5d78', '#1f2937'),
    'teal': ('Teal', '#14897f', '#0f5f58'),
    'indigo': ('Indigo', '#4f46e5', '#1e1b4b'),
    'graphite': ('Graphite', '#3f3f46', '#18181b'),
}

DRAWERS = {
    # name: (label, CSS background)
    'aurora': ('Aurora', 'linear-gradient(135deg, #1e3c72 0%, #2a5298 50%, #6dd5ed 100%)'),
    'dusk': ('Dusk', 'linear-gradient(135deg, #2b1a3d 0%, #71639e 55%, #e3a6c1 100%)'),
    'forest': ('Forest', 'linear-gradient(135deg, #0b3d2e 0%, #1d6b4f 55%, #8fd3a8 100%)'),
    'ember': ('Ember', 'linear-gradient(135deg, #3a1c14 0%, #b4432b 55%, #f6b26b 100%)'),
    'midnight': ('Midnight', 'linear-gradient(160deg, #0f172a 0%, #1e293b 60%, #334155 100%)'),
    'lagoon': ('Lagoon', 'linear-gradient(135deg, #0f4c5c 0%, #14897f 55%, #a8e6cf 100%)'),
    'blush': ('Blush', 'linear-gradient(135deg, #f8e1e7 0%, #f3c4d0 50%, #e7a3b5 100%)'),
    'mist': ('Mist', 'linear-gradient(135deg, #eef2f7 0%, #dde5f0 60%, #c9d6e8 100%)'),
    'solid': ('Graphite', '#26262b'),
}

LIGHT_DRAWERS = ('blush', 'mist')

FONTS = {
    'system': ('System default', None),
    'inter': ('Inter', 'Inter'),
    'roboto': ('Roboto', 'Roboto'),
    'open_sans': ('Open Sans', 'Open Sans'),
    'lato': ('Lato', 'Lato'),
    'poppins': ('Poppins', 'Poppins'),
    'montserrat': ('Montserrat', 'Montserrat'),
    'nunito': ('Nunito', 'Nunito'),
    'source_sans': ('Source Sans 3', 'Source Sans 3'),
    'rubik': ('Rubik', 'Rubik'),
}

CHOICES = {
    'layout': ['classic', 'sidebar', 'mini'],
    'palette': list(PALETTES) + ['custom'],
    'drawer': list(DRAWERS) + ['custom', 'image'],
    'icon_shape': ['rounded', 'square', 'circle', 'plain'],
    'font': list(FONTS),
    'font_size': ['small', 'normal', 'large'],
    'zoom': ['90', '100', '110', '120'],
    'input_style': ['default', 'underline', 'filled', 'rounded'],
    'checkbox_style': ['default', 'rounded', 'circle', 'square'],
    'radio_style': ['default', 'filled', 'ring', 'square'],
    'separator_style': ['default', 'line', 'dashed', 'tinted'],
    'tab_style': ['default', 'pills', 'underline', 'boxed'],
    'popup_anim': ['none', 'fade', 'zoom', 'slide'],
    'loader': ['default', 'spinner', 'dots', 'bars', 'pulse', 'ring', 'dual', 'wave', 'square', 'bounce',
               'progress'],
    'list_density': ['comfortable', 'compact'],
    'chatter': ['auto', 'bottom'],
}

BOOLEANS = ['dark', 'list_striped', 'sticky_list', 'sidebar_pinned', 'report_preview', 'greeting',
            'drawer_group']

COLORS = ['primary_color', 'navbar_color', 'drawer_color']

DEFAULTS = {
    'layout': 'classic',
    'palette': 'plum',
    'primary_color': '#71639e',
    'navbar_color': '#71639e',
    'drawer': 'dusk',
    'drawer_color': '#2b1a3d',
    'icon_shape': 'rounded',
    'font': 'system',
    'font_size': 'normal',
    'zoom': '100',
    'input_style': 'default',
    'checkbox_style': 'default',
    'radio_style': 'default',
    'separator_style': 'default',
    'tab_style': 'default',
    'popup_anim': 'fade',
    'loader': 'default',
    'list_density': 'comfortable',
    'chatter': 'auto',
    'dark': False,
    'list_striped': False,
    'sticky_list': True,
    'sidebar_pinned': True,
    'report_preview': False,
    'greeting': True,
    'drawer_group': False,
    'favorites': [],
}

# preferences every user keeps for himself, even when the appearance is set by the company
PERSONAL = ['dark', 'zoom', 'sidebar_pinned', 'favorites', 'report_preview', 'greeting', 'drawer_group']

HEX = re.compile(r'^#[0-9a-fA-F]{6}$')


def sanitize(values):
    """Keep only known keys with allowed values."""
    clean = {}
    for key, value in (values or {}).items():
        if key in CHOICES:
            value = str(value)
            if value in CHOICES[key]:
                clean[key] = value
        elif key in BOOLEANS:
            clean[key] = bool(value)
        elif key in COLORS:
            if isinstance(value, str) and HEX.match(value):
                clean[key] = value.lower()
        elif key == 'favorites':
            if isinstance(value, (list, tuple)):
                clean[key] = [int(v) for v in value if isinstance(v, int) or str(v).isdigit()][:60]
    return clean


def contrast_color(hex_color):
    """Black or white text, whichever reads better on the colour."""
    red, green, blue = (int(hex_color[i:i + 2], 16) for i in (1, 3, 5))
    luminance = (0.299 * red + 0.587 * green + 0.114 * blue) / 255
    return '#1f2328' if luminance > 0.6 else '#ffffff'


def colors(prefs):
    if prefs['palette'] == 'custom':
        return prefs['primary_color'], prefs['navbar_color']
    _label, primary, navbar = PALETTES[prefs['palette']]
    return primary, navbar


def head_values(prefs, drawer_image_url=None, sidebar_image_url=None):
    """CSS classes and variables applied to the html element before the web client starts."""
    primary, navbar = colors(prefs)
    if prefs['drawer'] == 'custom':
        drawer = prefs['drawer_color']
    elif prefs['drawer'] == 'image' and drawer_image_url:
        drawer = "center / cover no-repeat url('%s')" % drawer_image_url
    else:
        drawer = DRAWERS.get(prefs['drawer'], DRAWERS['dusk'])[1]
    classes = ['o_axs_theme', 'o_axs_layout_%s' % prefs['layout'], 'o_axs_icon_%s' % prefs['icon_shape'],
               'o_axs_font_%s' % prefs['font'], 'o_axs_fs_%s' % prefs['font_size'],
               'o_axs_input_%s' % prefs['input_style'], 'o_axs_check_%s' % prefs['checkbox_style'],
               'o_axs_radio_%s' % prefs['radio_style'], 'o_axs_sep_%s' % prefs['separator_style'],
               'o_axs_tab_%s' % prefs['tab_style'], 'o_axs_anim_%s' % prefs['popup_anim'],
               'o_axs_loader_%s' % prefs['loader'], 'o_axs_density_%s' % prefs['list_density'],
               'o_axs_chatter_%s' % prefs['chatter']]
    if prefs['dark']:
        classes.append('o_axs_dark')
    if prefs['list_striped']:
        classes.append('o_axs_striped')
    if prefs['sticky_list']:
        classes.append('o_axs_sticky')
    if prefs['sidebar_pinned'] and prefs['layout'] == 'sidebar':
        classes.append('o_axs_pinned')
    if contrast_color(navbar) == '#ffffff':
        classes.append('o_axs_navbar_dark')
    if prefs['drawer'] in LIGHT_DRAWERS or (prefs['drawer'] == 'custom' and contrast_color(prefs['drawer_color']) != '#ffffff'):
        classes.append('o_axs_drawer_light')
    font = FONTS[prefs['font']][1]
    style = {
        '--axs-primary': primary,
        '--axs-on-primary': contrast_color(primary),
        '--axs-navbar': navbar,
        '--axs-on-navbar': contrast_color(navbar),
        '--axs-drawer-bg': drawer,
        '--axs-zoom': str(int(prefs['zoom']) / 100),
    }
    if font:
        style['--axs-font'] = "'%s'" % font
    if sidebar_image_url:
        style['--axs-sidebar-image'] = "url('%s')" % sidebar_image_url
    return {
        'classes': ' '.join(classes),
        'style': '; '.join('%s: %s' % item for item in style.items()),
        'theme_color': navbar if navbar.lower() != '#ffffff' else primary,
        'dark': prefs['dark'],
    }
