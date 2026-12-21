"""Resolve independent style profiles and materialize portable source trees."""

import json
import math
import re
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MODULES = ROOT / 'modules'


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


REGISTRY = read(MODULES / 'registry.json')


def merge(base, patch, key='style'):
    """Reject typos and incompatible override values before creating the copy."""
    if isinstance(base, dict) and isinstance(patch, dict):
        result = base.copy()
        for name, value in patch.items():
            if name not in base:
                raise ValueError(f'未知样式参数 {key}.{name}')
            result[name] = merge(base[name], value, f'{key}.{name}')
        return result
    if isinstance(base, list) and isinstance(patch, list) and len(base) == len(patch):
        return [merge(a, b, f'{key}[{i}]') for i, (a, b) in enumerate(zip(base, patch))]
    if (
        type(base) in (float, int)
        and type(patch) in (float, int)
        and math.isfinite(patch)
    ):
        if patch > 0 or (patch == 0 and (base == 0 or '[' in key)):
            return patch
    if type(base) is bool and type(patch) is bool:
        return patch
    if isinstance(base, str) and isinstance(patch, str):
        if key.endswith('.reflection'):
            valid = patch in ('soft', 'gloss', 'muted')
        elif re.fullmatch('#?[a-fA-F0-9]{6}', base):
            valid = re.fullmatch(
                ('#' if base.startswith('#') else '') + '[a-fA-F0-9]{6}', patch
            )
        else:
            valid = re.fullmatch(r'[\w .,\-]+', patch)
        if valid:
            return patch
    raise ValueError(f'样式参数类型、长度或取值有误 {key}')


def profile(name, override=None):
    spec = REGISTRY[name]
    common = {}
    for layer in spec['styles']:
        data = read(ROOT / 'styles' / (layer + '.json'))
        for key, value in data.items():
            common[key] = (
                merge(common[key], value, 'style.' + key) if key in common else value
            )
    # The stable group key is independent of the selected profile filename.
    result = {
        group: {**common, **read(ROOT / 'styles' / (file + '.json'))}
        for group, file in spec.get('profiles', {}).items()
    } or common
    return merge(result, read(override)) if override else result


def materialize(name, dest, override=None):
    style = profile(name, override)
    shutil.copytree(
        MODULES / name,
        dest,
        ignore=shutil.ignore_patterns('__pycache__', '*.pyc', '.DS_Store'),
    )
    for file in REGISTRY[name]['shared']:
        directory = 'scripts' if file == 'expand_cell.py' else 'core'
        shutil.copy2(ROOT / directory / file, dest / file)
    (dest / 'style.json').write_text(
        json.dumps(style, ensure_ascii=False, indent=2) + '\n', encoding='utf-8'
    )
    return dest


def build(name, source, output):
    command = REGISTRY[name].get('command', ['node', 'build.cjs'])
    subprocess.run([*command, str(output.resolve())], cwd=source, check=True)
