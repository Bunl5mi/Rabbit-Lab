from pathlib import Path
from io import BytesIO
from urllib.request import Request, build_opener, HTTPRedirectHandler
from PIL import Image
from PIL import JpegImagePlugin
from PIL import ImageOps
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
MAX_TEXTURE_SOURCE = 64 * 1024 * 1024
MAX_TEXTURE_OUTPUT = 3 * 1024 * 1024
TEXTURE_MAX_WIDTH = 1720
TEXTURE_MAX_HEIGHT = 2400
TEXTURE_REPORTS = []
MAX_TOTAL = 120 * 1024 * 1024
MAX_PIXELS = 40000000
MAX_COUNT = 300
FORMATS = {'.png': 'PNG', '.jpg': 'JPEG', '.jpeg': 'JPEG', '.webp': 'WEBP'}

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

opener = build_opener(NoRedirect())

def verify(name, data):
    if not data:
        raise ValueError('图片数据为空，请检查原始素材地址')
    if len(data) > MAX_FILE:
        raise ValueError(f'文件大小 {len(data) / 1048576:.2f} MiB，超过 12 MiB 限制')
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
    limit = MAX_TEXTURE_SOURCE if gallery else MAX_FILE
    with opener.open(request, timeout=60 if gallery else 20) as response:
        declared = response.headers.get('Content-Length')
        if declared and declared.isdigit() and int(declared) > limit:
            raise ValueError(f'原始文件约 {int(declared) / 1048576:.2f} MiB，超过允许下载的 {limit / 1048576:.0f} MiB')
        data = response.read(limit + 1)
        if not data:
            raise ValueError('服务器返回了空文件')
        if len(data) > limit:
            raise ValueError(f'原始文件超过允许下载的 {limit / 1048576:.0f} MiB')
        print(f'  原始下载容量：{len(data) / 1048576:.2f} MiB')
        return data

def optimize_kindle_texture(path, source, data):
    if source not in GALLERY_SOURCES:
        return data
    expected_path = GALLERY_SOURCES[source][0]
    if path.relative_to(ROOT).as_posix() != expected_path:
        raise ValueError('纹理来源与目标路径不匹配')
    if not data:
        raise ValueError('纹理原始数据为空')
    if len(data) > MAX_TEXTURE_SOURCE:
        raise ValueError('原始纹理超过 64 MiB')
    with Image.open(BytesIO(data)) as probe:
        if probe.format != 'PNG':
            raise ValueError(f'硫酸纸必须为 PNG，实际格式为 {probe.format}')
        original_width, original_height = probe.size
        if original_width < 1 or original_height < 1:
            raise ValueError('硫酸纸尺寸无效')
        if original_width * original_height > MAX_PIXELS:
            raise ValueError(f'硫酸纸原始尺寸 {original_width} × {original_height}，超过 4000 万像素保护限制')
        if getattr(probe, 'n_frames', 1) != 1:
            raise ValueError('硫酸纸不支持动态 PNG')
        probe.verify()
    original_size = len(data)
    print(f'  硫酸纸原图：{original_width} × {original_height}，{original_size / 1048576:.2f} MiB')
    with Image.open(BytesIO(data)) as original:
        original.load()
        has_alpha = 'A' in original.getbands() or 'transparency' in original.info
        original_mode = original.mode
        original_icc = original.info.get('icc_profile')
        oriented = ImageOps.exif_transpose(original)
        try:
            width, height = oriented.size
            if original_size <= MAX_TEXTURE_OUTPUT and width <= TEXTURE_MAX_WIDTH and height <= TEXTURE_MAX_HEIGHT and (width, height) == (original_width, original_height) and original.getexif().get(274, 1) == 1:
                output_data = data
                final_width, final_height = width, height
                action = '直接保留原图'
            else:
                mode = 'RGBA' if has_alpha else ('L' if oriented.mode == 'L' else 'RGB')
                if oriented.mode in ('I', 'I;16', 'I;16B', 'I;16L', 'F'):
                    raise ValueError('检测到高位深纹理，请保留原图并单独处理，避免颜色损失')
                working = oriented.convert(mode)
                try:
                    ratio = min(1.0, TEXTURE_MAX_WIDTH / width, TEXTURE_MAX_HEIGHT / height)
                    resampling = getattr(Image, 'Resampling', Image).LANCZOS
                    output_data = None
                    final_width, final_height = width, height
                    for attempt in range(12):
                        target_width = max(1, round(width * ratio))
                        target_height = max(1, round(height * ratio))
                        if (target_width, target_height) == working.size:
                            candidate = working.copy()
                        else:
                            candidate = working.resize((target_width, target_height), resample=resampling, reducing_gap=3.0)
                        try:
                            buffer = BytesIO()
                            options = {'format': 'PNG', 'compress_level': 9, 'optimize': True}
                            if original_icc and len(original_icc) <= 512 * 1024:
                                options['icc_profile'] = original_icc
                            candidate.save(buffer, **options)
                            candidate_data = buffer.getvalue()
                        finally:
                            candidate.close()
                        print(f'  优化尝试 {attempt + 1}：{target_width} × {target_height}，{len(candidate_data) / 1048576:.2f} MiB')
                        if len(candidate_data) <= MAX_TEXTURE_OUTPUT:
                            output_data = candidate_data
                            final_width, final_height = target_width, target_height
                            break
                        next_ratio = ratio * min(0.90, max(0.65, (MAX_TEXTURE_OUTPUT / len(candidate_data)) ** 0.5 * 0.96))
                        if next_ratio >= ratio:
                            break
                        ratio = next_ratio
                    if not output_data:
                        raise ValueError('硫酸纸在限定次数内未能优化至 3 MiB')
                    action = '高质量等比缩放' if (final_width, final_height) != (width, height) else 'PNG 无损重编码'
                finally:
                    working.close()
        finally:
            if oriented is not original:
                oriented.close()
    verified_width, verified_height = verify(path.name, output_data)
    if (verified_width, verified_height) != (final_width, final_height):
        raise ValueError('纹理优化后的实际尺寸与目标尺寸不一致')
    with Image.open(BytesIO(output_data)) as checked:
        output_alpha = 'A' in checked.getbands() or 'transparency' in checked.info
        if has_alpha and not output_alpha:
            raise ValueError('纹理优化后透明通道丢失')
    TEXTURE_REPORTS.append({
        'path': path.as_posix(),
        'original_width': original_width,
        'original_height': original_height,
        'original_size': original_size,
        'original_mode': original_mode,
        'width': final_width,
        'height': final_height,
        'size': len(output_data),
        'alpha': has_alpha,
        'action': action
    })
    print(f'  ✓ Kindle 纹理完成：{final_width} × {final_height}，{len(output_data) / 1048576:.2f} MiB')
    return output_data


def write_texture_optimization_report(report):
    if not TEXTURE_REPORTS:
        return
    report.write('\n## Bunny Doll · Kindle 纹理优化报告\n\n')
    report.write('| 素材 | 原图尺寸 | 原图容量 | 工作室尺寸 | 工作室容量 | 处理方式 |\n')
    report.write('|---|---|---|---|---|---|\n')
    for item in TEXTURE_REPORTS:
        path = item['path']
        old_dimensions = str(item['original_width']) + ' × ' + str(item['original_height'])
        dimensions = str(item['width']) + ' × ' + str(item['height'])
        original_mb = item['original_size'] / 1048576
        output_mb = item['size'] / 1048576
        action = item['action']
        report.write(f'| {path} | {old_dimensions} | {original_mb:.2f} MiB | {dimensions} | {output_mb:.2f} MiB | {action} |\n')
    report.write('\n### 手机内存与透明度检查\n\n')
    for item in TEXTURE_REPORTS:
        path = item['path']
        old_memory = item['original_width'] * item['original_height'] * 4 / 1048576
        memory = item['width'] * item['height'] * 4 / 1048576
        alpha = '有，已保留' if item['alpha'] else '无'
        density = item['width'] / 430
        report.write(f'- {path}：估算 RGBA 解码内存 {old_memory:.2f} → {memory:.2f} MiB，透明度：{alpha}，宽度倍率 {density:.2f}×。\n')
    report.write('\n原始 Gallery 母版未修改。工作室仅生成适合手机预览与高清导出的纹理副本。\n')
    report.write('\n尺寸缩小可能减少极细微颗粒，实际效果以 Kindle 成品对照为准。\n')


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
    'wiki/top-zh.jpg': ('维基百科中文顶栏', 'width', 430),
    'wiki/top-en.jpg': ('维基百科英文顶栏', 'width', 430),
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
        report.write('\n原始 Gallery 文件保持不变，工作室纹理按手机高清导出要求进行必要的尺寸与 PNG 容量优化。\n')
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
                            if source in GALLERY_SOURCES:
                                data = optimize_kindle_texture(path, source, data)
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
        write_texture_optimization_report(report)
    print(f'全部验证完成，新增 {len(prepared)} 张素材。')

if __name__ == '__main__':
    main()
