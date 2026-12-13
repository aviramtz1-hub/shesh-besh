"""Builds the game from src/.
  python3 build.py            -> index.html            (GitHub Pages: local three.js, installable app, works offline)
  python3 build.py artifact   -> dist/artifact.html    (the claude.ai artifact: three.js from cdnjs)
Env NET picks the network (default nets/v23.bin)."""
import base64, os, sys
target = sys.argv[1] if len(sys.argv) > 1 else 'pages'
net = os.environ.get('NET', 'nets/v23.bin')
s = open('src/shesh-besh.src.html', encoding='utf8').read()
s = s.replace('@@NET@@', base64.b64encode(open(net, 'rb').read()).decode())
CDN = '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>'
assert CDN in s
if target == 'pages':
    s = s.replace(CDN, '<script src="vendor/three.min.js"></script>')
    head = ('<link rel="manifest" href="manifest.webmanifest"><meta name="theme-color" content="#7a4e2a">'
            '<link rel="icon" href="icons/icon-192.png"><link rel="apple-touch-icon" href="icons/apple-touch-icon.png">'
            '<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">')
    s = s.replace('</title>', '</title>' + head, 1)
    sw = "<script>if('serviceWorker' in navigator&&location.protocol==='https:'){addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));}</script>"
    s = s.replace('</body>', sw + '</body>', 1)
    open('index.html', 'w', encoding='utf8').write(s)
    print('index.html', len(s))
else:
    os.makedirs('dist', exist_ok=True)
    open('dist/artifact.html', 'w', encoding='utf8').write(s)
    print('dist/artifact.html', len(s))
