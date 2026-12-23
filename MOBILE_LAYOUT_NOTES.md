# NOVOCAIN mobile layout update

This update improves the layout on narrow phones (including 360–420px screens):
- Prevents horizontal page-level scrolling.
- Wraps the public and admin navigation on small screens.
- Keeps movie and series cards in a two-column responsive grid.
- Stacks uploader form fields and action buttons vertically.
- Resizes analytics cards and charts.
- Converts analytics tables into compact mobile cards so columns do not force sideways swiping.
- Constrains authentication forms and media previews to the viewport.

Test on a phone by opening `index.html`, `auth.html`, `admin.html`, and `analysis.html` at a narrow viewport. Some individual content areas (such as long text) may wrap, but the overall page should not require horizontal swiping.
