from pathlib import Path
import runpy
import sys
from tempfile import TemporaryDirectory
import unittest

from fastapi.testclient import TestClient

SCRIPTS = Path(__file__).resolve().parents[1] / "scripts"
sys.path.insert(0, str(SCRIPTS))
server = runpy.run_path(str(SCRIPTS / "serve-api.py"))


class ApiTest(unittest.TestCase):
    def setUp(self):
        class Translator:
            def translate(self, text):
                if text == "I think we need to go shoping":
                    return "gist", "We go for food.", {"status": "ok", "time": "ni gan per mela."}
                return "strict", "UNSUPPORTED", {"status": "unsupported", "time": None}

        self.client = TestClient(server["create_app"](Translator))
        self.addCleanup(self.client.__exit__, None, None, None)
        self.client.__enter__()

    def completions(self, **overrides):
        return self.client.post("/v1/chat/completions", json={
            "model": "time-language",
            "messages": [{"role": "user", "content": "I think we need to go shoping"}],
            **overrides,
        })

    def test_lists_model_and_returns_openai_chat_completion(self):
        models = self.client.get("/v1/models")
        self.assertEqual(models.status_code, 200)
        self.assertEqual(models.json()["data"][0]["id"], "time-language")
        response = self.completions()
        self.assertEqual(response.status_code, 200)
        completion = response.json()
        self.assertEqual(completion["object"], "chat.completion")
        self.assertEqual(completion["model"], "time-language")
        self.assertEqual(completion["choices"][0]["message"], {
            "role": "assistant", "content": "ni gan per mela.",
        })
        self.assertTrue(completion["time_language"]["approximate"])

    def test_unsupported_text_is_a_normal_completion(self):
        response = self.completions(messages=[{"role": "user", "content": [{"type": "text", "text": "No match."}]}])
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["choices"][0]["message"]["content"], "UNSUPPORTED")

    def test_returns_openai_errors_for_missing_model_and_streaming(self):
        unknown = self.completions(model="missing")
        self.assertEqual(unknown.status_code, 404)
        self.assertEqual(unknown.json()["error"]["code"], "model_not_found")
        streaming = self.completions(stream=True)
        self.assertEqual(streaming.status_code, 400)
        self.assertEqual(streaming.json()["error"]["param"], "stream")

    def test_rejects_empty_or_missing_user_message(self):
        for messages in [[], [{"role": "system", "content": "Translate."}], [{"role": "user", "content": " "}]]:
            response = self.completions(messages=messages)
            self.assertEqual(response.status_code, 400)
            self.assertEqual(response.json()["error"]["type"], "invalid_request_error")


class FrontendTest(unittest.TestCase):
    def test_serves_github_pages_build_and_api_together(self):
        asset_url = "/time-language/assets/index.js"
        html = f'<script type="module" src="{asset_url}"></script>'
        with TemporaryDirectory() as dist:
            frontend = Path(dist)
            (frontend / "index.html").write_text(html, encoding="utf-8")
            (frontend / "assets").mkdir()
            (frontend / "assets" / "index.js").write_text("export {}", encoding="utf-8")

            with TestClient(server["create_app"](object, frontend=frontend)) as client:
                self.assertEqual(client.get("/").text, html)
                asset = client.get(asset_url)
                self.assertEqual(asset.status_code, 200)
                self.assertEqual(asset.text, "export {}")
                self.assertEqual(client.get("/v1/models").json()["data"][0]["id"], "time-language")
