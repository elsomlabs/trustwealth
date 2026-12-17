import subprocess, time, json, sys, os
from playwright.sync_api import sync_playwright
PAGES = [('index.html','Home'),('about/index.html','About'),('services/index.html','Services'),('services/pensions/index.html','Services / Pensions'),('services/investments/index.html','Services / Investments & Wealth Management'),('services/protection/index.html','Services / Protection Insurance'),('services/business-protection/index.html','Services / Business Protection'),('services/equity-release/index.html','Services / Equity Release'),('contact/index.html','Contact'),('blog/index.html','Blog'),('blog/equity-release-what-should-homeowners-consider/index.html','Blog / Equity Release: What Should Homeowners Consider?'),('blog/do-you-have-enough-financial-protection-in-place/index.html','Blog / Do You Have Enough Financial Protection In Place?'),('blog/investing-for-the-long-term-what-should-you-consider/index.html','Blog / Investing For The Long Term: What Should You Consider?'),('blog/how-to-review-your-pension-before-retirement/index.html','Blog / How To Review Your Pension Before Retirement'),('cookies/index.html','Cookies'),('privacy-policy/index.html','Privacy Policy'),('complaints-procedure/index.html','Complaints Procedure'),('404.html','404')]
only = sys.argv[1:]
FONTCSS = "@font-face{font-family:'Big Shoulders Display';src:url(/__f/bsd.woff2) format('woff2');font-weight:100 900}@font-face{font-family:'Geist';src:url(/__f/geist.woff2) format('woff2');font-weight:100 900}"
EX = open('/home/claude/tw/fig/extract.js').read(); DP = open('/home/claude/tw/fig/depseudo.js').read()
srv = subprocess.Popen(['python3','-m','http.server','8798'], cwd='/home/claude/tw/edit', stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
os.makedirs('/home/claude/tw/fig/json', exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 2560, 'height': 1440}, reduced_motion='no-preference')
    def route(r):
        u = r.request.url
        if 'fonts.googleapis.com' in u: return r.fulfill(status=200, content_type='text/css', body=FONTCSS)
        if '/__f/' in u: return r.fulfill(status=200, content_type='font/woff2', body=open('/home/claude/tw/fig/' + u.split('/__f/')[1], 'rb').read())
        if '127.0.0.1' in u: return r.continue_()
        return r.abort()
    pg.route('**/*', route)
    for i, (path, name) in enumerate(PAGES):
        if only and str(i) not in only: continue
        pg.goto(f'http://127.0.0.1:8798/{path}'); pg.wait_for_load_state('networkidle')
        pg.evaluate('document.querySelectorAll("img[loading=lazy]").forEach(i=>i.loading="eager")')
        pg.evaluate('document.querySelectorAll("[data-count]").forEach(e=>{const t=e.textContent; e.textContent=(e.dataset.prefix||"")+e.dataset.count+(e.dataset.suffix||"")})')
        pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(600)
        pg.evaluate('document.querySelectorAll("[data-reveal],.words").forEach(e=>e.classList.add("is-in"))'); pg.add_style_tag(content='*,*::before,*::after{transition:none!important;animation:none!important}'); pg.wait_for_timeout(300)
        pg.evaluate('window.scrollTo(0,0)')
        n = pg.evaluate(DP)
        d = pg.evaluate(EX); d['name'] = name + ' — Desktop 2560'; d['path'] = path
        json.dump(d, open(f'/home/claude/tw/fig/json/{i:02d}.json', 'w'), separators=(',', ':'), ensure_ascii=False)
        print(i, name, d['h'], d['count'], len(json.dumps(d, separators=(',', ':'))), 'pseudo', n)
    b.close()
srv.terminate()
