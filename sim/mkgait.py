# SPDX-License-Identifier: GPL-3.0-or-later
import json
g=json.load(open('/mnt/project-files/pd-mechanism-map/source/src/gait.json'));h=json.load(open('/home/user/sim/hc.json'));h.pop('strides')
g['HC']=h;json.dump(g,open('/home/user/web/src/gait.json','w'),separators=(',',':'))
