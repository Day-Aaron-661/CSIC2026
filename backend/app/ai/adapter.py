"""A（API）與 B（AI 流程）之間的轉接層。

對應 A 在 backend/app/ai_hook.py 定義的介面：
    generator.generate(question) -> ai_hook.AnswerResult(answer, status, citations, error)
由 create_app(generator=RagGenerator(...)) 傳入。
- status "ok"：依文件產生的草稿；citations 為實際引用的來源，答案中的 [n] 對應 citations 第 n 筆。
  來源只放在 citations，答案文字不附來源清單；沒有任何引用時，答案末尾附上 UNVERIFIED_NOTE。
- status "failed"：沒有草稿（找不到文件、LLM 未設定或失敗）；error 為短代碼，A 會改顯示固定說明文字。
ai_hook 只存在於 A 的新版後端，因此在 generate() 內才 import。
"""
import logging
import re
from typing import Callable

from .citations import UNVERIFIED_NOTE, sub_citations
from .pipeline import STATUS_ANSWERED, generate_answer

log = logging.getLogger(__name__)

# 回傳 Mentor 已核准問答資料列（/api/knowledge 格式）的函式
KnowledgeSource = Callable[[], list[dict]]


# 模型自己加在答案開頭或結尾、獨立成一行的草稿標示，例如
# "DRAFT:"、"**DRAFT** (Pending mentor review)"、"*(Note: This is a draft awaiting mentor review.)*"。
# 介面已經會標示草稿，這些文字留著會被預填進 Mentor 的答案框。
_LABEL_DECORATION = re.compile(r"[*_\[\]()>#`]")
_DRAFT_LABEL = re.compile(
    r"(?:note:\s*)?(?:this (?:answer )?is an? )?draft\b[\s:.,\-—–]*"
    r"(?:(?:for|awaiting|pending|requires?|needs?)?[\w\s,\-—–]{0,40}\b(?:mentor|review)\b[\w\s,.\-—–]{0,30})?",
    re.IGNORECASE,
)
MAX_LABEL_LENGTH = 80


def _is_draft_label(line: str) -> bool:
    text = " ".join(_LABEL_DECORATION.sub(" ", line).split())
    return 0 < len(text) <= MAX_LABEL_LENGTH and _DRAFT_LABEL.fullmatch(text) is not None


def strip_draft_labels(answer: str) -> str:
    """拿掉答案開頭和結尾獨立成一行的草稿標示；正文裡的句子不動。"""
    lines = answer.strip().splitlines()
    while lines and (not lines[0].strip() or _is_draft_label(lines[0])):
        lines.pop(0)
    while lines and (not lines[-1].strip() or _is_draft_label(lines[-1])):
        lines.pop()
    return "\n".join(lines)


def renumber_citations(answer: str, numbers: list[int]) -> str:
    """把答案中的 [n]（context 段落編號）改成引用清單中的順序 1..k。程式碼裡的 [n] 不動。"""
    mapping = {old: new for new, old in enumerate(numbers, start=1)}
    return sub_citations(answer, mapping.get)


class RagGenerator:
    """B 的 AnswerGenerator 實作。generate() 不會拋出例外。"""

    def __init__(self, knowledge_source: KnowledgeSource | None = None, **options):
        """
        Args:
            knowledge_source: 取得已核准問答的函式（例如讀 A 的 repository），會一併納入檢索；可省略。
            options: 傳給 pipeline.generate_answer，例如 docs_dir、top_k、rewrite_query。
        """
        self.knowledge_source = knowledge_source
        self.options = options

    def _knowledge(self) -> list[dict] | None:
        if self.knowledge_source is None:
            return None
        try:
            return list(self.knowledge_source())
        except Exception:
            log.warning("Could not load approved answers; retrieving from documents only", exc_info=True)
            return None

    def generate(self, question: str):
        from ..ai_hook import AnswerResult, Citation, failed

        question = (question or "").strip()
        if not question:
            return failed("empty_question")
        try:
            result = generate_answer(question, self._knowledge(), **self.options)
        except Exception as exc:  # 檢索等非預期錯誤
            log.exception("AI pipeline failed")
            return failed(f"pipeline_error:{type(exc).__name__}")

        if result.status != STATUS_ANSWERED:
            return failed(result.error or result.status)
        answer = strip_draft_labels(result.answer)
        if not answer:
            return failed("empty_response")

        citations = [Citation(source=c.source, snippet=c.snippet) for c in result.citations]
        answer = renumber_citations(answer, [c.number for c in result.citations])
        if not citations:
            answer = f"{answer}\n\n{UNVERIFIED_NOTE}"
        return AnswerResult(answer=answer, status="ok", citations=citations)
