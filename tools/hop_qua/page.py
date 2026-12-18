"""Streamlit page: package the gift box game for a class and show the setup guide."""

import re

import streamlit as st

from tools.common import tool_state
from tools.hop_qua.generator import (
    DEFAULT_PASSWORD,
    GUIDE,
    MAX_CLASS_NAME_LENGTH,
    MIN_PASSWORD_LENGTH,
    build_package,
)

SLUG = "hop-qua"
k = tool_state(SLUG)


def _file_name(class_name: str) -> str:
    slug = re.sub(r"[^\w]+", "_", class_name.strip(), flags=re.UNICODE).strip("_")
    return f"hop_qua_{slug}.zip" if slug else "hop_qua.zip"


def render() -> None:
    st.title("🎁 Hộp quà may mắn")
    st.write(
        "Mỗi bé được một lượt mở hộp quà; phụ huynh chơi cùng lúc trên điện thoại qua một đường link. "
        "Trong hộp có vé tham dự hoặc lời chúc do cô soạn. Trò chơi chạy miễn phí trên "
        "Google Apps Script + Google Sheets bằng tài khoản Google của cô."
    )

    st.subheader("1. Tải gói cài đặt")
    class_name = st.text_input(
        "Tên lớp (hiện trên đầu trang và trên vé)",
        key=k("class_name"),
        max_chars=MAX_CLASS_NAME_LENGTH,
        placeholder="Ví dụ: Mầm 1 — bỏ trống để ẩn",
    )
    password = st.text_input(
        "Mật khẩu quản trị ban đầu",
        key=k("password"),
        value=DEFAULT_PASSWORD,
        help="Dùng để vào trang giáo viên lần đầu. Nên đổi lại trong trang quản trị trước khi gửi link.",
    )
    if len(password) < MIN_PASSWORD_LENGTH:
        st.warning(f"Mật khẩu cần ít nhất {MIN_PASSWORD_LENGTH} ký tự.")
        return

    st.download_button(
        "⬇️ Tải gói Apps Script (.zip)",
        data=build_package(class_name, password),
        file_name=_file_name(class_name),
        mime="application/zip",
        type="primary",
    )
    st.caption("Gói gồm `Code.gs`, `Index.html`, `appsscript.json` và hướng dẫn `HUONG-DAN.md`.")

    st.subheader("2. Làm theo hướng dẫn")
    with st.expander("Hướng dẫn triển khai", expanded=False):
        guide = GUIDE.read_text(encoding="utf-8")
        st.markdown(guide.split("\n", 1)[1])  # drop the H1; the page has its own title
