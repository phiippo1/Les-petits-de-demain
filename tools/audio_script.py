#!/usr/bin/env python3
"""Exporte les textes à narrer (un fichier .txt par page et par langue) pour générer l'audio hors ligne
(ElevenLabs ou autre). Aucune clé d'API n'est utilisée ici.
Usage : python3 tools/audio_script.py dollar-voyageur   → dossier audio_scripts/<livre>/<langue>/pN.txt
Placer ensuite les MP3 dans content/books/<livre>/audio/<langue>/pN.mp3 et déclarer dans book.json :
  "audio": { "fr": { "p1": "audio/fr/p1.mp3", ... } }"""
import json, os, re, sys
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bid = sys.argv[1]; base = f'content/books/{bid}'
book = json.load(open(f'{root}/{base}/book.json', encoding='utf-8'))
for lang in book['languages']:
    s = json.load(open(f'{root}/{base}/strings/{lang}.json', encoding='utf-8'))
    d = f'{root}/audio_scripts/{bid}/{lang}'; os.makedirs(d, exist_ok=True)
    for pg in book['pages']:
        c = s['pages'][pg['id']]
        txt = c['title'] + '.\n' + re.sub(r'^[—–-]\s*', '', c['text'], flags=re.M)
        open(f'{d}/{pg["id"]}.txt', 'w', encoding='utf-8').write(txt)
print('Scripts écrits dans', f'{root}/audio_scripts/{bid}')
