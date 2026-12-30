import re
p='/home/user/web/site/index.html';s=open(p).read()
def R(a,b,n=1):
    global s
    assert s.count(a)>=1,a[:60]; s=s.replace(a,b,n)
R('짙은 보라색 첫 화면에 유전자별 파란 막대와 주황 막대가 있다.','유전자를 고르면 3D 뇌 회로와 Master Map에서 눈과 보행으로 이어질 수 있는 길이 차례로 켜지고, 공개 동작 자료로 걷는 3D 인체가 건강 고령, 파킨슨병 ON·OFF, FOG 유무의 걸음을 비교한다. 짙은 보라색 첫 화면에 유전자별 파란 막대와 주황 막대가 있다.')
R('Evidence map, gene atlas.','Evidence map, gene atlas, basal ganglia circuit, gait simulation.')
R('--gaitb:light-dark(#fdeee0,#402411)}','--gaitb:light-dark(#fdeee0,#402411);\n--plum:light-dark(#83386f,#e39bd0);--line2:light-dark(#8f86a8,#7d729c);--card:var(--bg);--eye-bg:var(--eyeb);--gait-bg:var(--gaitb);--plum-bg:light-dark(#f7e8f3,#3a2036);--wh:light-dark(#1f7a63,#63cfae);--wa:light-dark(#6a4fc4,#b7a2ff);--wb:light-dark(#b0264e,#ff8aa8);--wg:light-dark(#8a6100,#f2c14e)}')
css=open('/home/user/web/src/vis.css').read()
R('/* 논문 */',css+'\n/* 논문 */')
R('<a href="#links">기전 연결</a>','<a href="#circuit">뇌 회로</a><a href="#walk">걸음 모형</a><a href="#links">기전 연결</a>')
R('<section class="band soft" id="links">',open('/home/user/web/src/vis.html').read()+'\n<section class="band soft" id="links">')
R('환자의 비디오나 동작 자료도 들어 있지 않다.','환자의 비디오는 들어 있지 않다. 동작 자료는 집단 평균만 실었고 개인의 자료는 없다.')
R('<div><h3>의료 정보가 아니다</h3>',open('/home/user/web/src/notes.html').read()+'<div><h3>의료 정보가 아니다</h3>')
R('<div class="need"><div><h4>아직','<p class="jump"><button class="btn" data-go="circuit">뇌 회로에서 길 보기</button>${hasModel(g.s)?`<button class="btn" data-go="walk">${g.s} 걸음 모형 보기</button>`:\'\'}</p>\n<div class="need"><div><h4>아직')
R("for(const b of $('list').children)b.setAttribute('aria-pressed',b.dataset.s==cur)};","for(const b of $('list').children)b.setAttribute('aria-pressed',b.dataset.s==cur);sync()};")
R("let cur='LRRK2';",open('/home/user/web/src/glue.js').read()+"\nlet cur='LRRK2';")
R('<script src="data.js"></script>','<script src="data.js"></script>')
open(p,'w').write(s)
