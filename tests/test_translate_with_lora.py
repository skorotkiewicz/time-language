import unittest

from scripts.time_language_model import translate_with_rewriter


class RewriterTest(unittest.TestCase):
    def setUp(self):
        self.input = "I think we need to go shoping"
        self.calls = []
        self.rewrites = {
            "strict": "We need to go shopping.",
            "gist": "We go for food.",
        }

    def rewrite(self, english, mode):
        self.assertEqual(english, self.input)
        self.calls.append(mode)
        return self.rewrites[mode]

    @staticmethod
    def validate(english):
        return {
            "We go for food.": {"status": "ok", "time": "ni gan per mela."},
            "UNSUPPORTED": {"status": "unsupported", "time": None},
        }.get(english, {"status": "invalid", "time": None})

    def test_invalid_strict_rewrite_tries_gist(self):
        mode, rewrite, result = translate_with_rewriter(self.input, self.rewrite, self.validate)
        self.assertEqual(self.calls, ["strict", "gist"])
        self.assertEqual((mode, rewrite, result["time"]), ("gist", "We go for food.", "ni gan per mela."))

    def test_valid_strict_rewrite_preserves_single_attempt(self):
        self.rewrites["strict"] = "We go for food."
        mode, _, result = translate_with_rewriter(self.input, self.rewrite, self.validate)
        self.assertEqual(self.calls, ["strict"])
        self.assertEqual((mode, result["status"]), ("strict", "ok"))

    def test_strict_request_skips_gist(self):
        mode, _, result = translate_with_rewriter(self.input, self.rewrite, self.validate, strict=True)
        self.assertEqual(self.calls, ["strict"])
        self.assertEqual((mode, result["status"]), ("strict", "invalid"))

    def test_gist_can_decline(self):
        self.rewrites["gist"] = "UNSUPPORTED"
        mode, _, result = translate_with_rewriter(self.input, self.rewrite, self.validate)
        self.assertEqual((mode, result["status"]), ("gist", "unsupported"))


if __name__ == "__main__":
    unittest.main()
