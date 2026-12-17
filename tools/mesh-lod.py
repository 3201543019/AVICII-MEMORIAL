"""Optional rebuild of the distant version of the user's original carved stone.
Uses vertex clustering. Requires NumPy only; no build-time Python dependency."""
from pathlib import Path
import numpy as np
import struct
root=Path(__file__).resolve().parents[1]/'site'
buf=(root/'stone.bin').read_bytes()
nv,ni=struct.unpack('<II',buf[:8])
v=np.frombuffer(buf,'<i2',nv*3,offset=8).reshape(-1,3)
idx=np.frombuffer(buf,'<u2',ni,offset=8+6*nv).reshape(-1,3)
b=np.frombuffer(buf,'u1',nv,offset=8+6*nv+2*ni)
keys,inv=np.unique(np.floor(v/(128*3.35)),axis=0,return_inverse=True)
inv=inv.reshape(-1)
freq=np.bincount(inv)
def avg(a):return (np.bincount(inv,weights=a)/freq).round()
p=np.column_stack([avg(v[:,i]) for i in range(3)]).astype('<i2')
f=inv[idx];f=f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2])].astype('<u2')
(root/'stone-lod.bin').write_bytes(struct.pack('<II',len(p),f.size)+p.tobytes()+f.tobytes()+avg(b).astype('u1').tobytes())
print('LOD:',len(p),'vertices',len(f),'triangles')
