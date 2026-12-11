import re
def strip_comments(s): return re.sub(r'/\*.*?\*/', '', s, flags=re.S)
def parse(s):
    """renvoie une liste de noeuds: ('rule', selectors, body) | ('at', prelude, children|None, raw)"""
    s = strip_comments(s); i = 0; n = len(s); out = []
    def block(i):
        nodes = []
        while i < n:
            while i < n and s[i] in ' \t\r\n': i += 1
            if i >= n: break
            if s[i] == '}': return nodes, i+1
            j = i; depth = 0; inq = None
            while j < n:
                ch = s[j]
                if inq:
                    if ch == inq and s[j-1] != '\\': inq = None
                elif ch in '"\'': inq = ch
                elif ch == '(': depth += 1
                elif ch == ')': depth -= 1
                elif depth == 0 and ch in '{;': break
                j += 1
            pre = s[i:j].strip()
            if j < n and s[j] == ';':
                nodes.append(('raw', pre + ';')); i = j+1; continue
            # bloc
            if pre.startswith('@media') or pre.startswith('@supports'):
                kids, k = block(j+1); nodes.append(('at', pre, kids)); i = k; continue
            # bloc simple (règle, @keyframes, @property, @font-face)
            k = j+1; d = 1; inq = None
            while k < n and d:
                ch = s[k]
                if inq:
                    if ch == inq and s[k-1] != '\\': inq = None
                elif ch in '"\'': inq = ch
                elif ch == '{': d += 1
                elif ch == '}': d -= 1
                k += 1
            body = s[j+1:k-1]
            if pre.startswith('@'): nodes.append(('atraw', pre, body))
            else: nodes.append(('rule', [p.strip() for p in split_sel(pre)], body))
            i = k
        return nodes, i
    nodes, _ = block(0)
    return nodes
def split_sel(pre):
    parts = []; depth = 0; cur = ''
    for ch in pre:
        if ch == '(': depth += 1
        elif ch == ')': depth -= 1
        if ch == ',' and depth == 0: parts.append(cur); cur = ''
        else: cur += ch
    parts.append(cur); return parts
def min_body(b):
    b = re.sub(r'\s+', ' ', b).strip()
    b = re.sub(r'\s*([{};,])\s*', r'\1', b)
    b = re.sub(r':\s+', ':', b)
    return b.rstrip(';')
def emit(nodes, minify=True):
    out = []
    for nd in nodes:
        if nd[0] == 'raw': out.append(nd[1])
        elif nd[0] == 'rule':
            if not nd[1]: continue
            out.append(','.join(nd[1]) + '{' + (min_body(nd[2]) if minify else nd[2].strip()) + '}')
        elif nd[0] == 'atraw':
            body = nd[2]
            if minify: body = re.sub(r'\s+', ' ', body); body = re.sub(r'\s*([{};,])\s*', r'\1', body); body = re.sub(r':\s+', ':', body)
            out.append(nd[1] + '{' + body.strip() + '}')
        elif nd[0] == 'at':
            inner = emit(nd[2], minify)
            if inner: out.append(nd[1] + '{' + inner + '}')
    return ''.join(out) if minify else '\n'.join(out)
def all_rules(nodes):
    for nd in nodes:
        if nd[0] == 'rule': yield nd
        elif nd[0] == 'at': yield from all_rules(nd[2])
