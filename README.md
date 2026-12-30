# 파킨슨병 유전자 근거 지도

파킨슨병과 parkinsonism 유전자 54개마다 안구운동과 보행에 대한 사람 근거가 얼마나 있는지 보여 주는 정적 웹 페이지다. 3D 뇌 회로, Master Map, 측정한 평균 걸음을 재생하는 3D 인체가 들어 있다.

연구용 문헌 정리이며 진단이나 치료에 쓸 수 없다. AI(Claude)가 정리했고 전문가 검토 전이다.

- `docs/`: 웹 페이지. `docs/index.html`을 브라우저로 열면 된다. GitHub Pages의 폴더로 그대로 쓸 수 있다.
- `src/`: 페이지를 만드는 코드. `patch.py`가 `index.v1.html`에 3D 구역을 넣고 `build_vis.js`가 3D 파일을 만든다. 근거 원본과 Master Map 원본은 이 저장소에 없고, 스크립트의 경로는 작업 환경 기준이다.
- `sim/`: 걸음 계산과 Blender 스크립트, `pd_gait_walker.blend`와 `.glb`(집단 5개의 걸음).
- `docs/THIRD_PARTY.txt`: 외부 자료의 출처와 이용 조건.

## 남은 일
- Shida 2023 동작 자료의 figshare 기록에는 라이선스 표시가 없다. CARE-PD README에 적힌 CC BY 4.0을 근거로 집단 평균만 실었으며, 저자에게 직접 확인하지는 않았다.
- 근거 등급의 전문가 검토와 작성자 표기를 정한다.
