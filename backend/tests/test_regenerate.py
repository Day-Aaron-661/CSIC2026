"""POST /api/questions/{id}/regenerate: a new AI draft for a failed one."""
import threading

from fastapi.testclient import TestClient

from app.ai_hook import FAILED_ANSWER, AnswerResult, Citation
from app.main import create_app


class SwitchableGenerator:
    """Returns ``self.result``; raises when it is an exception instance."""

    def __init__(self, result):
        self.result = result
        self.questions = []

    def generate(self, question):
        self.questions.append(question)
        if isinstance(self.result, Exception):
            raise self.result
        return self.result


class BlockingGenerator:
    """Fails on the first call; later calls wait for ``release`` and then succeed."""

    def __init__(self):
        self.calls = 0
        self.started = threading.Event()
        self.release = threading.Event()

    def generate(self, question):
        self.calls += 1
        if self.calls == 1:
            raise RuntimeError("model unavailable")
        self.started.set()
        assert self.release.wait(5)
        return AnswerResult(answer="Run make dev [1].", status="ok",
                            citations=[Citation(source="SETUP.md", snippet="make dev")])


OK = AnswerResult(answer="Run make dev [1].", status="ok",
                  citations=[Citation(source="SETUP.md", snippet="make dev", locator="L3")])


def make(tmp_path, generator, **kwargs):
    client = TestClient(create_app(tmp_path / "test.sqlite3", generator=generator, **kwargs))
    return client


def failed_question(client):
    item = client.post("/api/questions", json={"question": "How do I start the dev server?"}).json()
    assert item["ai_status"] == "failed"
    return item


def test_regenerate_replaces_a_failed_draft(tmp_path):
    generator = SwitchableGenerator(RuntimeError("503"))
    client = make(tmp_path, generator)
    item = failed_question(client)

    generator.result = OK
    response = client.post(f"/api/questions/{item['id']}/regenerate")
    assert response.status_code == 200
    new = response.json()
    assert new["id"] == item["id"] and new["created_at"] == item["created_at"]
    assert (new["ai_status"], new["ai_error"], new["status"]) == ("ok", None, "pending")
    assert new["ai_answer"] == "Run make dev [1]."
    assert new["citations"] == [{"source": "SETUP.md", "snippet": "make dev", "locator": "L3"}]
    assert generator.questions == ["How do I start the dev server?"] * 2
    # Stored, not just returned; still waiting for review; no review history added.
    assert client.get(f"/api/questions/{item['id']}").json() == new
    assert [q["id"] for q in client.get("/api/questions?status=pending").json()] == [item["id"]]
    assert client.get(f"/api/questions/{item['id']}/reviews").json() == []


def test_regenerate_that_fails_again_records_the_new_reason(tmp_path):
    generator = SwitchableGenerator(RuntimeError("503"))
    client = make(tmp_path, generator)
    item = failed_question(client)
    assert item["ai_error"] == "exception:RuntimeError"

    generator.result = AnswerResult(answer="", status="failed", error="no_context")
    new = client.post(f"/api/questions/{item['id']}/regenerate").json()
    assert (new["ai_status"], new["ai_error"], new["ai_answer"]) == ("failed", "no_context", FAILED_ANSWER)
    assert new["citations"] == []

    # Still failed, so it can be tried again.
    generator.result = OK
    assert client.post(f"/api/questions/{item['id']}/regenerate").json()["ai_status"] == "ok"


def test_regenerate_timeout_is_stored_as_failed(tmp_path):
    release = threading.Event()

    class Slow:
        calls = 0

        def generate(self, question):
            self.calls += 1
            if self.calls == 1:
                raise RuntimeError("first try fails")
            release.wait(2)
            return OK

    client = make(tmp_path, Slow(), ai_timeout_seconds=0.2)
    item = failed_question(client)
    new = client.post(f"/api/questions/{item['id']}/regenerate").json()
    release.set()
    assert (new["ai_status"], new["ai_error"]) == ("failed", "timeout")


def test_only_failed_pending_drafts_can_be_regenerated(tmp_path):
    generator = SwitchableGenerator(OK)
    client = make(tmp_path, generator)

    ok_item = client.post("/api/questions", json={"question": "Q1"}).json()
    assert client.post(f"/api/questions/{ok_item['id']}/regenerate").status_code == 409

    generator.result = RuntimeError("503")
    failed = failed_question(client)
    review = client.post(f"/api/questions/{failed['id']}/review", json={"answer": "Run make dev.", "reviewer": "M"})
    assert review.status_code == 200
    generator.result = OK
    assert client.post(f"/api/questions/{failed['id']}/regenerate").status_code == 409
    after = client.get(f"/api/questions/{failed['id']}").json()
    assert (after["status"], after["reviewed_answer"], after["ai_status"]) == ("approved", "Run make dev.", "failed")

    assert client.post("/api/questions/999/regenerate").status_code == 404
    assert len(generator.questions) == 2  # neither the 409s nor the 404 called the model


def test_regenerate_placeholder_question_is_rejected(tmp_path):
    client = TestClient(create_app(tmp_path / "test.sqlite3"))  # placeholder generator
    item = client.post("/api/questions", json={"question": "Q?"}).json()
    assert item["ai_status"] == "placeholder"
    assert client.post(f"/api/questions/{item['id']}/regenerate").status_code == 409


def test_second_regenerate_while_one_is_running_is_rejected(tmp_path):
    generator = BlockingGenerator()
    client = make(tmp_path, generator)
    item = failed_question(client)
    url = f"/api/questions/{item['id']}/regenerate"

    first = {}
    worker = threading.Thread(target=lambda: first.setdefault("response", client.post(url)))
    worker.start()
    assert generator.started.wait(5)
    try:
        second = client.post(url)
        assert second.status_code == 409
        assert "already" in second.json()["detail"]
    finally:
        generator.release.set()
        worker.join(5)
    assert first["response"].status_code == 200
    assert first["response"].json()["ai_status"] == "ok"
    assert generator.calls == 2  # one creation, one regeneration


def test_approval_during_regeneration_wins(tmp_path):
    generator = BlockingGenerator()
    client = make(tmp_path, generator)
    item = failed_question(client)

    result = {}
    worker = threading.Thread(target=lambda: result.setdefault(
        "response", client.post(f"/api/questions/{item['id']}/regenerate")))
    worker.start()
    assert generator.started.wait(5)
    try:
        review = client.post(f"/api/questions/{item['id']}/review",
                             json={"answer": "Run make dev.", "reviewer": "M"})
        assert review.status_code == 200
    finally:
        generator.release.set()
        worker.join(5)

    assert result["response"].status_code == 409
    stored = client.get(f"/api/questions/{item['id']}").json()
    # The mentor's answer stands; the late AI draft is discarded, not attached.
    assert (stored["status"], stored["reviewed_answer"]) == ("approved", "Run make dev.")
    assert (stored["ai_status"], stored["ai_answer"], stored["citations"]) == ("failed", FAILED_ANSWER, [])


def test_failure_notice_still_rejected_after_a_regeneration(tmp_path):
    """A mentor who loaded the failed draft before it was regenerated may submit
    the old notice; it must still be refused even though ai_status is now ok."""
    generator = SwitchableGenerator(RuntimeError("503"))
    client = make(tmp_path, generator)
    item = failed_question(client)
    generator.result = OK
    client.post(f"/api/questions/{item['id']}/regenerate")

    url = f"/api/questions/{item['id']}/review"
    assert client.post(url, json={"answer": FAILED_ANSWER, "reviewer": "M"}).status_code == 422
    assert client.post(url, json={"answer": "Run make dev [1].", "reviewer": "M"}).status_code == 200
