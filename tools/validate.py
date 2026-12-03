#!/usr/bin/env python3
"""Valide tous les livres : fichiers présents, textes complets dans chaque langue, chapitres, jeux et audio.
Usage : python3 tools/validate.py   (depuis la racine du projet)"""
import json, os, sys
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
J = lambda p: json.load(open(os.path.join(root, p), encoding='utf-8'))
GAMES = {'reveal', 'choice', 'sum', 'piggybank', 'dragdrop', 'picture-choice', 'hidden-objects', 'shop', 'memory', 'matching'}
errs = []
for e in J('content/library.json')['books']:
    base, bid = e['path'], e['id']; book = J(base + '/book.json')
    ids = [p['id'] for p in book['pages']]
    chap_pages = [pid for c in book.get('chapters', []) for pid in c['pages']]
    if sorted(chap_pages) != sorted(ids): errs.append(f'{bid}: chaque page doit appartenir à exactement un chapitre')
    for lang in book['languages']:
        try: s = J(f'{base}/strings/{lang}.json')
        except Exception as x: errs.append(f'{bid}: strings/{lang}.json illisible ({x})'); continue
        for c in book.get('chapters', []):
            if c['id'] not in s.get('chapters', {}): errs.append(f'{bid}/{lang}: chapitre {c["id"]} sans titre/mission')
        for pg in book['pages']:
            c = s['pages'].get(pg['id'])
            if not c or not c.get('title') or not c.get('text'): errs.append(f'{bid}/{lang}: page {pg["id"]} incomplète'); continue
            defs = pg.get('interactions') or ([pg['interaction']] if pg.get('interaction') else [])
            texts = c.get('interactions') or ([c['interaction']] if c.get('interaction') else [])
            if len(defs) != len(texts): errs.append(f'{bid}/{lang}: page {pg["id"]} : {len(defs)} jeu(x) mais {len(texts)} jeu(x) de textes')
            for d in defs:
                if d['type'] not in GAMES: errs.append(f'{bid}: page {pg["id"]} : type de jeu inconnu « {d["type"]} »')
        for k in book['illustrations']:
            if k not in s['alts']: errs.append(f'{bid}/{lang}: texte alternatif manquant pour {k}')
    for k, f in book['illustrations'].items():
        if not os.path.exists(os.path.join(root, base, f)): errs.append(f'{bid}: image absente {f}')
    for lang, pages in book.get('audio', {}).items():
        for pid, f in pages.items():
            if not os.path.exists(os.path.join(root, base, f)): errs.append(f'{bid}: audio absent {f}')
print('OK — aucun problème' if not errs else '\n'.join(errs)); sys.exit(1 if errs else 0)
