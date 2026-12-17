from pathlib import Path
from io import BytesIO
from urllib.request import Request, build_opener, HTTPRedirectHandler
from PIL import Image
from PIL import JpegImagePlugin
import json
import os
import re
import time
import subprocess
import tempfile

BASE = 'https://s3.bmp.ovh/'
GALLERY_SOURCES = {
    'gallery/IMG_2869.png': ('kindle/paper-warm.png', 'https://bunl5mi.github.io/gallery/images/IMG_2869.png'),
    'gallery/IMG_2870.png': ('kindle/paper-gray.png', 'https://bunl5mi.github.io/gallery/images/IMG_2870.png')
}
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
    gallery = GALLERY_SOURCES.get(source)
    url = gallery[1] if gallery else BASE + source
    request = Request(url, headers={'User-Agent': 'Rabbit-Lab-Asset-Importer/2.0'})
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
            if not isinstance(source, str):
                raise ValueError('素材来源必须为字符串：' + filename)
            gallery = GALLERY_SOURCES.get(source)
            if gallery is not None:
                if gallery[0] != folder + '/' + filename:
                    raise ValueError('Gallery 素材与目标文件不匹配：' + filename)
            elif not re.fullmatch(r'[0-9]{4}/[0-9]{2}/[0-9]{2}/[a-zA-Z0-9_-]{1,128}\.(?:png|jpg|jpeg|webp)', source):
                raise ValueError('素材来源路径无效：' + filename)
            path = directory / filename
            if path.is_symlink():
                raise ValueError('素材文件不能是符号链接')
            records.append((path, source))
    if not records or len(records) > MAX_COUNT:
        raise ValueError('素材数量必须在 1 至 300 之间')
    return records

DISPLAY_RULES = {
    'kindle/paper-warm.png': ('Kindle 暖色硫酸纸', 'width', 430),
    'kindle/paper-gray.png': ('Kindle 灰色硫酸纸', 'width', 430),
    'weread/topbar.jpg': ('顶部导航栏', 'width', 430),
    'weread/bottom-bar.jpg': ('底部阅读栏', 'width', 430),
    'weread/progress.jpg': ('阅读进度图标', 'height', 11),
    'weread/copyright.jpg': ('版权图标', 'height', 22),
    'weread/review-actions.jpg': ('书评互动图标', 'width', 191.86),
    'weread/rank-rising.jpg': ('飙升榜', 'height', 23),
    'weread/rank-search.jpg': ('热搜榜', 'height', 23),
    'weread/rank-new.jpg': ('新书榜', 'height', 23),
    'weread/rank-film.jpg': ('影视原著榜', 'height', 23),
    'weread/rank-total.jpg': ('总榜', 'height', 23),
    'weread/rank-masterpiece.jpg': ('神作榜', 'height', 23),
    'weread/badge-worth.jpg': ('值得一读', 'height', 37),
    'weread/badge-popular.jpg': ('脍炙人口', 'height', 37),
    'weread/badge-acclaimed.jpg': ('好评如潮', 'height', 37),
    'weread/badge-potential.jpg': ('神作/潜力', 'height', 37),
    'weread/badge-masterpiece.jpg': ('神作', 'height', 37),
    'translate/default-light.png': ('翻译默认浅色', 'height', 68),
    'translate/default-dark.png': ('翻译默认深色', 'height', 59),
    'translate/native-light.png': ('翻译原生浅色', 'height', 68),
    'translate/native-dark.png': ('翻译原生深色', 'height', 59)
}

def image_sampling(path):
    try:
        with Image.open(path) as image:
            if image.format != 'JPEG':
                return image.format or '未知'
            if image.mode == 'L':
                return 'JPEG 灰度'
            sampling = JpegImagePlugin.get_sampling(image)
            names = {0: '4:4:4', 1: '4:2:2', 2: '4:2:0'}
            return 'JPEG ' + names.get(sampling, '未知')
    except Exception:
        return '未识别'

def write_density_report(report, results):
    rows = []
    for path, width, height, size, status in results:
        key = path.relative_to(ROOT).as_posix()
        rule = DISPLAY_RULES.get(key)
        if not rule:
            continue
        label, axis, logical = rule
        pixels = width if axis == 'width' else height
        density = pixels / logical
        target = int(logical * 3 + 0.999999)
        direction = '宽' if axis == 'width' else '高'
        if density >= 3:
            level = '满足 3×'
        elif density >= 2:
            level = '满足 2×，3× 需放大'
        elif density >= 1:
            level = '满足 1×，建议高清化'
        else:
            level = '原尺寸显示也需放大'
        sampling = image_sampling(path)
        rows.append((key, label, width, height, direction, logical, target, density, sampling, level))
    if not rows:
        return
    report.write('\n## Bunny Doll · 高清素材检查\n\n')
    report.write('按 430px 逻辑画布和原版 CSS 标称尺寸估算，未改变任何原始图片。\n\n')
    report.write('| 素材 | 原始像素 | 显示尺寸 | 3× 目标 | 有效倍率 | 格式与采样 | 检查结果 |\n')
    report.write('|---|---|---|---|---|---|---|\n')
    for key, label, width, height, direction, logical, target, density, sampling, level in rows:
        report.write(f'| {label} | {width} × {height} | {direction} {logical:g}px | {direction} {target}px | {density:.2f}× | {sampling} | {level} |\n')
    kindle = [row for row in rows if row[0].startswith('kindle/')]
    if kindle:
        report.write('\n### Kindle · 原版硫酸纸纹理\n\n')
        report.write('按完整 430px 画布宽度保守估算。实际屏幕宽度小于整机宽度，纹理最终清晰度还取决于高度、裁切方式及原始颗粒。\n\n')
        for row in kindle:
            key, label, width, height, direction, logical, target, density, sampling, level = row
            path = ROOT / key
            with Image.open(path) as image:
                alpha = 'A' in image.getbands() or 'transparency' in image.info
                mode = image.mode
            decoded = width * height * 4 / 1048576
            report.write(f'- {label}：{width} × {height} px，颜色模式 {mode}，透明通道或透明色：{"有" if alpha else "无"}，估算 RGBA 解码内存 {decoded:.2f} MB。\n')
        report.write('\n两张纹理均保留源文件，不进行重新编码、锐化或尺寸压缩。\n')
    weread = [row for row in rows if row[0].startswith('weread/')]
    if weread:
        enough = sum(row[7] >= 3 for row in weread)
        medium = sum(2 <= row[7] < 3 for row in weread)
        low = sum(row[7] < 2 for row in weread)
        report.write(f'\n微信读书：共 {len(weread)} 张，达到 3× 像素需求 {enough} 张，达到 2× 但不足 3× 的 {medium} 张，不足 2× 的 {low} 张。\n')
        candidates = sorted((row for row in weread if row[7] < 3), key=lambda row: row[7])
        if candidates:
            report.write('\n### 建议优先检查的微信读书素材\n\n')
            for row in candidates:
                report.write(f'- {row[1]}：{row[7]:.2f}×，3× 导出约需放大 {3 / row[7]:.2f} 倍。\n')
    report.write('\n仅检查像素密度和编码方式，不能判断原图是否已经模糊、经过二次放大或存在压缩损伤。榜单、徽章受最大宽度限制时，实际像素密度可能更高。\n')
    report.write('\nJPEG 4:2:0 / 4:2:2 存在色度抽样，彩色文字及细线应结合真实 PNG 成品检查。\n')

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
        report.write('## Bunny Doll · 素材迁移结果\n\n')
        report.write('| 素材 | 尺寸 | 大小 | 状态 |\n')
        report.write('|---|---|---|---|\n')
        for path, width, height, size, status in results:
            report.write(f'| {path} | {width} × {height} | {size / 1024:.1f} KB | {status} |\n')
        report.write(f'\n验证成功：{len(results)} 张，新增：{len(prepared)} 张。\n')
        report.write(f'\n本次新增容量：{total / 1048576:.2f} MB。\n')
        write_density_report(report, results)
    print(f'全部验证完成，新增 {len(prepared)} 张素材。')

if __name__ == '__main__':
    main()
