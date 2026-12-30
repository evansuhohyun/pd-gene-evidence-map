# SPDX-License-Identifier: GPL-3.0-or-later
import gzip,struct,json,numpy as np
D='/home/user/sim/np/ara3d-data/package/assets/'
def load(f):
    b=gzip.decompress(open(D+f,'rb').read());n=struct.unpack('<I',b[4:8])[0];h=json.loads(b[8:8+n]);s=8+n
    ar={}
    for a in h['arrays']:
        t=np.dtype(a['type'].replace('Array','').lower()).newbyteorder('<')
        ar[a['name']]=np.frombuffer(b,t,a['length'],s+a['offset'])
    return h['meta'],ar
