"""Two small triangular monoliths. The field is in centimetres, Y points up."""
import numpy as np
from scipy import ndimage as nd
import vtk
from vtk.util.numpy_support import numpy_to_vtk,vtk_to_numpy
from pathlib import Path
from struct import pack
root=Path(__file__).resolve().parents[1]
rng=np.random.default_rng(5808)
verts=[]
colors=[]
tris=[]
count=0
def field(side):
    step=.68
    X,Y,Z=np.meshgrid(np.arange(-64,64,step,dtype='f'),np.arange(-66,66,step,dtype='f'),np.arange(-25,25,step,dtype='f'),indexing='ij')
    def noise(span):
        # independent multi-scale fractures of the sediment
        grid=np.ceil(np.array(X.shape)*step/span).astype(int)+3
        n=rng.standard_normal(grid,dtype='f')
        return nd.affine_transform(n,np.diag([step/span]*3),offset=1,output_shape=X.shape,order=1,mode='reflect')
    def join(a,b,r):
        return np.minimum(a,b)-np.maximum(r-np.abs(a-b),0)**2/(4*r)
    q=noise(15); slabs=noise(6)
    x=X+q*2.9+1.4*slabs
    y=Y+noise(15)*3+noise(7)*1.55
    z=Z+noise(30)*1.8+noise(9)*.8
    # Rounded, chipped edges with two planar faces
    d=join(join(55-x,y+55,8),(x-y+1)*.707,5)
    edge=np.clip(1-d/16.,0,1)
    d=join(d,15-np.abs(z+.035*x),11)
    d=join(d,112+x-y-abs(z)*.48,3)
    # Angular faults, weathering and thin dark fissures
    fissure=abs(.42*X-.86*Y+3.5*slabs+2.4*q-29)
    cracks=np.maximum(0,1-fissure/1.75)
    cut=np.maximum(0,1-abs(X+.8*Y+8*q+12)/4.5)
    d+=(noise(4)*.99+noise(2)*.71+noise(1.15)*.49+noise(.75)*.32)*(.46+edge*.61)
    d-=cracks*1.35+cut*1.9
    d=np.minimum(d,19-np.abs(Z))
    vol=vtk.vtkImageData()
    vol.SetDimensions(*d.shape);vol.SetSpacing(step,step,step);vol.SetOrigin(-64,-66,-25)
    vol.GetPointData().SetScalars(numpy_to_vtk(d.ravel(order='F'),deep=True))
    mc=vtk.vtkFlyingEdges3D();mc.SetInputData(vol);mc.SetValue(0,0)
    main=vtk.vtkPolyDataConnectivityFilter();main.SetInputConnection(mc.GetOutputPort());main.SetExtractionModeToLargestRegion()
    clean=vtk.vtkCleanPolyData();clean.SetInputConnection(main.GetOutputPort());clean.Update()
    dec=vtk.vtkQuadricDecimation();dec.SetInputConnection(clean.GetOutputPort())
    dec.SetTargetReduction(1-57200/clean.GetOutput().GetNumberOfPolys());dec.VolumePreservationOn();dec.Update()
    geo=dec.GetOutput()
    v=vtk_to_numpy(geo.GetPoints().GetData())
    faces=vtk_to_numpy(geo.GetPolys().GetData()).reshape(-1,4)[:,1:]
    idx=(v+[64,66,25]).T/step
    def sample(arr,p=idx):return nd.map_coordinates(arr,p,order=1,mode='nearest')
    def gradients(f):
        n=-np.array([sample(j) for j in np.gradient(f,step)])
        return n/np.maximum(.001,np.linalg.norm(n,axis=0))
    n=gradients(nd.gaussian_filter(d,.68))
    N=gradients(nd.gaussian_filter(d,2.25))
    # Broad skylight, raking cool side lighting, and a small amount of ambient occlusion
    n[:2]*=side;N[:2]*=side
    lambert=lambda w,m=n:np.maximum(0,np.dot(w,m))
    brightness=34+lambert([-.48,.84,.34])*108+lambert([.78,.32,-.49])*62+np.abs(n[0])*14
    brightness+=lambert([.2,.97,.1],N)*52+np.abs(N[2])*10
    albedo=1+sample(noise(16))*.083+sample(slabs)*.12+sample(noise(1.6))*.13+rng.standard_normal(len(v))*.125
    albedo*=1-sample(cracks)*.58-sample(cut)*.31
    occ=.4*np.maximum(0,-sample(nd.gaussian_filter(d,2)))+.21*np.maximum(0,-sample(nd.gaussian_filter(d,6)))
    brightness*=np.clip(albedo,.4,1.5)*np.exp(-np.clip(occ-.2,0,.96)*.5)
    # darken the lower facets and light the exposed top of the two stones
    v[:,0]=side*(v[:,0]-60)
    v[:,1]=side*v[:,1]*1.05
    brightness+=v[:,1]*.49
    return v,np.clip(brightness,15,244).astype('uint8'),faces
for side in (1,-1):
    v,c,f=field(side)
    verts.append(v);colors.append(c);tris.append(f+count);count+=len(v)
v=np.vstack(verts)
tri=np.vstack(tris).astype('<u2')
assert len(v)<65536 and tri.max()<len(v)
print(len(v),len(tri),v.min(0),v.max(0))
with open(root/'site/stone.bin','wb') as f:
    f.write(pack('<II',len(v),tri.size));f.write((v*128).round().astype('<i2').tobytes());f.write(tri.tobytes());f.write(np.concatenate(colors).tobytes())
