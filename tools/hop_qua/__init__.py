"""Hộp quà may mắn: real-time lucky gift box game for a class, hosted on Apps Script."""

from tools.base import Tool


def _render() -> None:
    # Imported lazily so loading the registry doesn't pull in every tool's UI.
    from tools.hop_qua.page import render

    render()


TOOL = Tool(
    slug="hop-qua",
    title="Hộp quà may mắn",
    icon="🎁",
    description="Trò chơi mở hộp quà cho phụ huynh cả lớp cùng chơi qua một đường link (Google Apps Script).",
    render=_render,
)
