"""Package the "Hộp quà may mắn" Apps Script project for one class.

The game itself (React front end + Apps Script back end) lives in ``web/`` and
is built with Node into ``apps_script/``, which is committed. This module only
fills in the class name and initial admin password and zips the result, so the
toolbox never needs Node at runtime.
"""

import argparse
import io
import json
import re
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
APPS_SCRIPT_DIR = HERE / "apps_script"
GUIDE = HERE / "HUONG-DAN.md"
FILES = ("Code.gs", "Index.html", "appsscript.json")

DEFAULT_PASSWORD = "hopqua"
MIN_PASSWORD_LENGTH = 4  # same rule as adminSetPassword in web/server/core.js
MAX_CLASS_NAME_LENGTH = 30

# Lines of GAME_CONFIG in web/server/core.js, e.g. ``  className: '',``.
_CONFIG_LINE = r"^(\s*{key}: ).*,$"


def _set_config(code: str, key: str, value: str) -> str:
    # json.dumps yields a double-quoted string that is also a valid JS literal.
    literal = json.dumps(value, ensure_ascii=False)
    new, count = re.subn(_CONFIG_LINE.format(key=key), lambda m: f"{m.group(1)}{literal},", code,
                         count=1, flags=re.M)
    if count != 1:
        raise ValueError(f"GAME_CONFIG.{key} not found in Code.gs; rebuild web/ (npm run build)")
    return new


def configure_code(code: str, class_name: str = "", password: str = DEFAULT_PASSWORD) -> str:
    """Return Code.gs with the class name and initial admin password filled in."""
    class_name = class_name.strip()
    if len(class_name) > MAX_CLASS_NAME_LENGTH:
        raise ValueError(f"Tên lớp tối đa {MAX_CLASS_NAME_LENGTH} ký tự.")
    if len(password) < MIN_PASSWORD_LENGTH:
        raise ValueError(f"Mật khẩu cần ít nhất {MIN_PASSWORD_LENGTH} ký tự.")
    code = _set_config(code, "className", class_name)
    return _set_config(code, "defaultPassword", password)


def build_package(class_name: str = "", password: str = DEFAULT_PASSWORD) -> bytes:
    """Zip Code.gs, Index.html, appsscript.json and the setup guide."""
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
        for name in FILES:
            data = (APPS_SCRIPT_DIR / name).read_text(encoding="utf-8")
            if name == "Code.gs":
                data = configure_code(data, class_name, password)
            zf.writestr(name, data)
        zf.writestr(GUIDE.name, GUIDE.read_text(encoding="utf-8"))
    return buf.getvalue()


def main() -> None:
    parser = argparse.ArgumentParser(description="Đóng gói trò chơi Hộp quà may mắn cho một lớp (Apps Script).")
    parser.add_argument("-l", "--lop", default="", help="Tên lớp hiện trên trò chơi, ví dụ 'Mầm 1' (bỏ trống để ẩn)")
    parser.add_argument("-p", "--password", default=DEFAULT_PASSWORD, help="Mật khẩu quản trị ban đầu")
    parser.add_argument("-o", "--output", default="hop_qua_apps_script.zip", help="Tệp .zip đầu ra")
    args = parser.parse_args()
    try:
        data = build_package(args.lop, args.password)
    except ValueError as e:
        parser.error(str(e))
    Path(args.output).write_bytes(data)
    print(f"Đã tạo {args.output}")
