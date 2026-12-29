import json
import re
import unittest

from test_theme_languages import HTML, ROOT, run_javascript


class IdleReturnTest(unittest.TestCase):
    def test_all_themes_load_the_script(self):
        for path in sorted(HTML.glob("*.theme.html")):
            with self.subTest(theme=path.name):
                self.assertEqual(path.read_text(encoding="utf-8").count(
                    '<script src="idle-return.js" defer></script>'), 1)

    def test_javascript(self):
        redirect = (ROOT / "templates/themes/new-style.theme.html").read_text()
        redirect = re.search(r"<script>(.*?)</script>", redirect, re.S).group(1)
        redirect = redirect.replace("<!--$themeurl-->", "./ocean.theme.html?lang=de")
        driver = "var idleSource = " + json.dumps((HTML / "idle-return.js").read_text()) + ";\n"
        driver += "var redirectSource = " + json.dumps(redirect) + ";\n"
        driver += (ROOT / "tests/idle_return.js").read_text()
        self.assertEqual(run_javascript(driver), 57)


if __name__ == "__main__":
    unittest.main()
