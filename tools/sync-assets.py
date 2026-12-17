from pathlib import Path
from io import BytesIO
from urllib.request import Request, build_opener, HTTPRedirectHandler
from PIL import Image
import json
import os
import re
import time
import subprocess
import tempfile

BASE = 'https://s3.bmp.ovh/'
ROOT = Path('assets')
MAX_FILE = 12 * 1024 * 1024
MAX_TOTAL = 120 * 1024 * 1024
MAX_PIXELS = 40000000
MAX_COUNT = 300
FORMATS = {'.png': 'PNG', '.jpg': 'JPEG', '.jpeg': 'JPEG', '.webp': 'WEBP'}

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

opener = build_opener(NoRedirect())

def verify(name, data):
    if not data or len(data) > MAX_FILE:
        raise ValueError('文件大小异常')
    expected = FORMATS[Path(name).suffix.lower()]
    with Image.open(BytesIO(data)) as image:
        if image.format != expected:
            raise ValueError(f'预期 {expected}，实际 {image.format}')
        width, height = image.size
        if width < 1 or height < 1 or width * height > MAX_PIXELS:
            raise ValueError('图片尺寸异常')
        image.verify()
    with Image.open(BytesIO(data)) as image:
        image.load()
    return width, height

def download(source):
    request = Request(BASE + source, headers={'User-Agent': 'Rabbit-Lab-Asset-Importer/2.0'})
    with opener.open(request, timeout=20) as response:
        return response.read(MAX_FILE + 1)

def no_duplicates(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError('素材清单中存在重复名称：' + key)
        result[key] = value
    return result

def read_manifest():
    file = Path('tools/asset-manifest.json')
    manifest = json.loads(file.read_text(encoding='utf-8'), object_pairs_hook=no_duplicates)
    if not isinstance(manifest, dict):
        raise ValueError('素材清单格式错误')
    records = []
    if ROOT.is_symlink():
        raise ValueError('素材根目录不能是符号链接')
    for folder, entries in manifest.items():
        if not re.fullmatch(r'[a-z][a-z0-9_-]{0,47}', folder):
            raise ValueError('模板目录名称无效')
        if not isinstance(entries, dict):
            raise ValueError('模板素材列表无效')
        directory = ROOT / folder
        if directory.is_symlink():
            raise ValueError('素材目录不能是符号链接')
        for filename, source in entries.items():
            if not re.fullmatch(r'[a-zA-Z0-9][a-zA-Z0-9_-]{0,95}\.(?:png|jpg|jpeg|webp)', filename):
                raise ValueError('素材文件名无效：' + filename)
            if not isinstance(source, str) or not re.fullmatch(r'[0-9]{4}/[0-9]{2}/[0-9]{2}/[a-zA-Z0-9_-]{1,128}\.(?:png|jpg|jpeg|webp)', source):
                raise ValueError('素材来源路径无效：' + filename)
            path = directory / filename
            if path.is_symlink():
                raise ValueError('素材文件不能是符号链接')
            records.append((path, source))
    if not records or len(records) > MAX_COUNT:
        raise ValueError('素材数量必须在 1 至 300 之间')
    return records

def main():
    if os.environ.get('GITHUB_REPOSITORY') != 'Bunl5mi/Rabbit-Lab':
        raise SystemExit('仅允许 Rabbit-Lab 运行')
    if os.environ.get('GITHUB_REF') != 'refs/heads/main':
        raise SystemExit('仅允许 main 分支运行')
    records = read_manifest()
    prepared = []
    results = []
    errors = []
    total = 0
    print(f'素材清单：{len(records)} 张')
    with tempfile.TemporaryDirectory() as temp:
        for index, (path, source) in enumerate(records):
            try:
                if path.exists():
                    if not path.is_file() or path.stat().st_size > MAX_FILE:
                        raise ValueError('已有素材大小或类型异常')
                    data = path.read_bytes()
                    width, height = verify(path.name, data)
                    status = '已有素材'
                else:
                    for attempt in range(3):
                        try:
                            data = download(source)
                            width, height = verify(path.name, data)
                            break
                        except Exception:
                            if attempt == 2:
                                raise
                            time.sleep(2)
                    total += len(data)
                    if total > MAX_TOTAL:
                        raise SystemExit('本次新增素材超过 120MB')
                    staged = Path(temp) / str(index)
                    staged.write_bytes(data)
                    prepared.append((path, staged))
                    status = '下载成功'
                results.append((path, width, height, len(data), status))
                print(f'✓ {path} | {width} × {height} | {status}')
            except Exception as error:
                errors.append(str(path))
                print(f'::error::{path}：{error}')
        if errors:
            raise SystemExit('未提交本批素材，失败项目：' + ', '.join(errors))
        for path, staged in prepared:
            path.parent.mkdir(parents=True, exist_ok=True)
            with path.open('xb') as output:
                output.write(staged.read_bytes())
        if prepared:
            subprocess.run(['git', 'add', '--'] + [str(path) for path, staged in prepared], check=True)
    with open(os.environ['GITHUB_STEP_SUMMARY'], 'a', encoding='utf-8') as report:
        report.write('## Rabbit Studio · 素材迁移结果\n\n')
        report.write('| 素材 | 尺寸 | 大小 | 状态 |\n')
        report.write('|---|---|---|---|\n')
        for path, width, height, size, status in results:
            report.write(f'| {path} | {width} × {height} | {size / 1024:.1f} KB | {status} |\n')
        report.write(f'\n验证成功：{len(results)} 张，新增：{len(prepared)} 张。\n')
        report.write(f'\n本次新增容量：{total / 1048576:.2f} MB。\n')
    print(f'全部验证完成，新增 {len(prepared)} 张素材。')

if __name__ == '__main__':
    main()
