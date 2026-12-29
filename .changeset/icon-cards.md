---
"hallway": minor
---

App cards show the app's own icon, large, on a wash of its colour, instead of a drawing of a door. The state still shows as a shape, a word and a colour: the shape is on the icon's corner and again beside the word. Long names get two lines.

Hallway now picks the largest icon an app really offers (by its pixels, not by what the page says), and draws a small or transparent one on a tile rather than blowing it up. `AppView` has a new `thumbSize`: the icon's size in pixels.

Generated cards (`thumbnails.mode: card`) are redrawn to match: the app's icon, its framework and `repo @ branch`, without the name and address that are printed right under them. Cards from an older version are replaced by themselves.

Also fixed: the header's counts no longer run over the title on a phone, and the explanations of the `orphaned` and `exposed` badges can be hovered and stay on the page.
