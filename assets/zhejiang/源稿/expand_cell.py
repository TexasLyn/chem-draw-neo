#!/usr/bin/env python3
"""Expand reviewed fractional sites for Neo. No external libraries, no CIF execution."""
import argparse
from collections import Counter
from fractions import Fraction
from itertools import product
import json
import math
from pathlib import Path
import re


def coordinate(expr, xyz):
    expr = expr.lower().replace(' ', '')
    terms = re.findall(r'[+-]?(?:[xyz]|\d+/\d+|\d+(?:\.\d+)?)', expr)
    if not terms or ''.join(terms) != expr or any(t[0] not in '+-' for t in terms[1:]):
        raise ValueError(f'不支持的坐标表达式 {expr}')
    total = Fraction(0)
    for term in terms:
        v = term.lstrip('+-')
        total += (-1 if term.startswith('-') else 1) * (xyz['xyz'.index(v)] if v in 'xyz' else Fraction(v))
    return total % 1


def expand(data):
    basis, types = data['basis'], data['types']
    if len(basis) != 3 or any(len(v) != 3 for v in basis):
        raise ValueError('需提供三条基矢')
    (a,b,c),(d,e,f),(g,h,i) = basis
    vol = abs(a*(e*i-f*h)-b*(d*i-f*g)+c*(d*h-e*g))
    if not math.isfinite(vol) or vol < 1e-8:
        raise ValueError('无效晶胞')
    pool = {}
    for k, raw, occ in data['asymmetric']:
        if occ != 1 or k not in range(len(types)):
            raise ValueError('只处理满占位且已定义类别的位点')
        xyz = [Fraction(str(n)) for n in raw]
        if len(xyz) != 3:
            raise ValueError('位点必须为三维')
        for op in data['operations']:
            p = tuple(coordinate(x, xyz) for x in op.split(','))
            if len(p) != 3 or pool.setdefault(p, k) != k:
                raise ValueError('坐标冲突或操作不完整')
    def count(points):
        c = Counter(points.values())
        return [c[k] for k in range(len(types))]
    if count(pool) != data['expected']:
        raise ValueError(f'独立计数与预期不符 {count(pool)}')
    closed = {}
    for p,k in pool.items():
        for q in product(*[(0,1) if x == 0 else (x,) for x in p]):
            closed[q] = k
    weighted = [sum(Fraction(1, 2**sum(x in (0,1) for x in p))
                    for p,k in closed.items() if k == t) for t in range(len(types))]
    if weighted != data['expected']:
        raise ValueError('边界均摊不符')
    def distance(p, q):
        return math.sqrt(sum(sum(float(p[t]-q[t])*basis[t][j] for t in range(3))**2 for j in range(3)))
    # Bound fractional displacement by the reciprocal plane spacings.
    spans = []
    for u,v in ((basis[1],basis[2]),(basis[2],basis[0]),(basis[0],basis[1])):
        spans.append(math.sqrt(sum((u[j-1]*v[j-2]-u[j-2]*v[j-1])**2 for j in range(3)))/vol)
    full = dict(closed)
    bonds = []
    checks = []
    for center,ligand,lo,hi,n in data.get('rules',[]):
        if center not in pool.values() or ligand not in pool.values() or not (0 <= lo < hi and n > 0):
            raise ValueError('请核对连接规则')
        lengths = []
        for p,k in closed.items():
            if k != center:
                continue
            matched = []
            for q,m in pool.items():
                if m != ligand:
                    continue
                ranges = [range(math.ceil(float(x-y)-hi*s-1e-8), math.floor(float(x-y)+hi*s+1e-8)+1)
                          for x,y,s in zip(p,q,spans)]
                if math.prod(map(len,ranges)) > 10000:
                    raise ValueError('邻域过大，检查基矢和距离单位')
                for shift in product(*ranges):
                    r = tuple(x+t for x,t in zip(q,shift))
                    dist = distance(p,r)
                    if p != r and lo <= dist <= hi:
                        matched.append(r)
                        lengths.append(dist)
            if len(matched) != n:
                raise ValueError(f'{types[k][0]} 在 {tuple(map(float,p))} 找到 {len(matched)} 个配体，预期 {n}')
            for r in matched:
                full[r] = ligand
                bonds.append((p,r))
        checks.append(dict(pair=[types[center][0],types[ligand][0]],coordination=n,
                           distance=[round(min(lengths),5),round(max(lengths),5)]))
    def spec(points):
        index = {p:i for i,p in enumerate(points)}
        edges = sorted({tuple(sorted((index[p],index[r]))) for p,r in bonds if r in index})
        if len(points)>500 or len(edges)>2000:
            raise ValueError('位点或连接数超过查图页容量，请缩小范围')
        return dict(basis=basis,types=types,sites=[dict(k=k,p=list(map(float,p))) for p,k in points.items()],
                    edges=[[a,b,'line'] for a,b in edges])
    return {'cell':spec(closed),'environment':spec(full),
            'check':dict(source=data.get('source',''),species=[t[0] for t in types],cell_counts=count(pool),
                         displayed=count(closed),volume=round(vol,5),periodic=checks)}


if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('input', type=Path)
    parser.add_argument('output', type=Path)
    args=parser.parse_args()
    result=expand(json.loads(args.input.read_text(encoding='utf8')))
    args.output.mkdir(parents=True,exist_ok=False)
    for name,record in result.items():
        (args.output/(name+'.json')).write_text(json.dumps(record,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
    print(result['check'])
