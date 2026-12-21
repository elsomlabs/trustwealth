# Put cv-page.html and cv-tail.html (made by gen6.py) into ../../index.html, replacing the two canvas sections.
import os
HERE=os.path.dirname(os.path.abspath(__file__)); IDX=os.path.join(HERE,'..','..','index.html')
s=open(IDX).read()
for f,tag in [('cv-page.html','<section class="cv cv--page d-only"'),('cv-tail.html','<section class="cv cv--tail d-only"')]:
    i=s.index(tag); j=s.index('</div></section>\n',i)+len('</div></section>\n')
    s=s[:i]+open(os.path.join(HERE,f)).read()+s[j:]
open(IDX,'w').write(s); print('index.html updated')
