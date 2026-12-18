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
    import hashlib, json
    build_id = hashlib.sha1(s.encode('utf8')).hexdigest()[:12]
    # automatic updates: the page checks version.json when it opens, when it comes back to the screen and every 15 minutes.
    # A new version is loaded at once if no game is going on; otherwise when the game ends (the game is saved anyway).
    sw = ("<script>(function(){const ME='" + build_id + "';"
          "if('serviceWorker' in navigator&&location.protocol==='https:'){addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));}"
          "let pending=false;"
          "const idle=()=>{try{return !G||G.phase==='over'||G.phase==='setup'||(pips(G.state,0)===167&&pips(G.state,1)===167);}catch(e){return true;}};"
          "const go=()=>{if(idle())location.reload();else pending=true;};"
          "const check=()=>{if(location.protocol!=='https:')return;fetch('version.json?t='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.json():null).then(v=>{if(v&&v.id&&v.id!==ME)go();}).catch(()=>{});};"
          "addEventListener('load',()=>setTimeout(check,3000));"
          "document.addEventListener('visibilitychange',()=>{if(!document.hidden)check();});"
          "setInterval(()=>{if(pending){if(idle())location.reload();}else check();},15*60*1000);"
          "setInterval(()=>{if(pending&&idle())location.reload();},5000);"
          "})();</script>")
    s = s.replace('</body>', sw + '</body>', 1)
    open('index.html', 'w', encoding='utf8').write(s)
    json.dump({'id': build_id}, open('version.json', 'w'))
    print('index.html', len(s))
else:
    os.makedirs('dist', exist_ok=True)
    open('dist/artifact.html', 'w', encoding='utf8').write(s)
    print('dist/artifact.html', len(s))
