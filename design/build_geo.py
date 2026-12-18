"""Shared geometry for v2.py: everything in build.py above its render step (perimeter, word, FONT, ...)."""
import os

_src = open(os.path.join(os.path.dirname(__file__), "build.py")).read()
exec(compile(_src.split("from playwright.sync_api import sync_playwright")[0], "build.py", "exec"))
