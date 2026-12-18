# Hero image

`hero.html` draws `docs/images/hero.png`: two iPhones (polished and glass) beside "Widgets by Apurva".

1. Put `polished.png` and `glass.png` here: the top 2640 px of each design sheet (`docs/images/sheet-*.png`).
2. Download the Google Fonts into `fonts/`: Bricolage Grotesque 800 as `brico.ttf`, Instrument Serif Italic as `instr.ttf`, Inter 500 as `inter500.ttf`.
3. Render at 2x:
   ```sh
   google-chrome --headless=new --hide-scrollbars --force-device-scale-factor=2 \
     --window-size=1400,820 --screenshot=hero.png "file://$PWD/hero.html"
   ```
