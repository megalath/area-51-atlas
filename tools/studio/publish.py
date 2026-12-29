"""Export lightweight, material-batched glTF from the actual reconstruction meshes."""
from stage import *
from collections import defaultdict
from functools import cache
from array import array
import json, struct, argparse
import sport, cabin

OUTPUT=HOME/'.studio'/'export'
OUTPUT.mkdir(parents=True,exist_ok=True)
# Metallic shading here is balanced for the web studio, not the baked room.
palette={
    'Unpolished silver': ('b9bec2',.949,.239),
    'Black panels': ('030406',.48,.535),
    'Dark ring': ('15191d',.34,.39),
    'Cast pewter':('87959d',.77,.32),
    'Darkened pewter':('434d56',.57,.423),
    'Arch · inactive':('818a8c',.64,.412),
    'Polished pewter':('b2c1c3',.81,.254),
    'Waveguide':('d8dbdb',.85,.286),
    'Honeycomb':('afb6b9',.71,.38),
}

class Export:
    """Write standard binary glTF. Vertices are converted to Y-up on export."""
    def __init__(self):
        self.buffer=bytearray()
        self.data={
            'asset':{'version':'2.0','generator':'Area 51 Atlas · metric studio'},
            'scenes':[{'nodes':[]}],'scene':0,'nodes':[],'meshes':[],
            'materials':[],'buffers':[],'bufferViews':[],'accessors':[],
        }
        self.groups=defaultdict(lambda:defaultdict(list))
    def accessor(self,a,dtype='VEC3',target=34962):
        n=len(self.data['bufferViews'])
        a=np.ascontiguousarray(a)
        self.data['bufferViews'].append({'buffer':0,'byteLength':a.nbytes,'byteOffset':len(self.buffer),'target':target})
        self.buffer+=a.tobytes()
        self.buffer+=b'\0'*(-len(self.buffer)%4)
        self.data['accessors'].append({
            'bufferView':n,'count':len(a),'type':dtype,
            'componentType':{'float32':5126,'uint16':5123,'uint32':5125}[str(a.dtype)],
            'min':np.atleast_1d(a.min(axis=0)).tolist(),'max':np.atleast_1d(a.max(axis=0)).tolist(),
        })
        return n
    @cache
    def material(self,m):
        b=bsdf(m)
        color,metal,rough=palette.get(m.name,(m.diffuse_color,b.inputs['Metallic'].default_value,b.inputs['Roughness'].default_value))
        rgba=list(rgb(color) if isinstance(color,str) else color)
        spec={'baseColorFactor':rgba,'metallicFactor':metal,'roughnessFactor':rough}
        self.data['materials'].append({'name':m.name,'pbrMetallicRoughness':spec,'doubleSided':True})
        return len(self.data['materials'])-1
    def collect(self,obj,depsgraph):
        ob=obj.evaluated_get(depsgraph)
        data=ob.to_mesh()
        data.transform(ob.matrix_world)
        data.calc_loop_triangles()
        section=obj.get('study',obj['section'])
        # Use corner normals to retain hard edges, the curved hull and the small glyphs on the flag.
        triangles=np.empty((len(data.loop_triangles),3),np.int32)
        data.loop_triangles.foreach_get('loops',triangles.reshape(-1))
        matids=np.empty(len(triangles),np.int32)
        data.loop_triangles.foreach_get('material_index',matids)
        vertex=np.empty(len(data.loops),np.int32)
        data.loops.foreach_get('vertex_index',vertex)
        pos=np.empty((len(data.vertices),3),np.float32)
        data.vertices.foreach_get('co',pos.reshape(-1))
        normals=np.empty((len(data.loops),3),np.float32)
        data.corner_normals.foreach_get('vector',normals.reshape(-1))
        for i in np.unique(matids):
            indices=triangles[matids==i].reshape(-1)
            m=self.material(data.materials[int(i)])
            xyz=pos[vertex[indices]]
            arr=np.concatenate([xyz,normals[indices]],axis=1)
            arr=arr[:,[0,2,1,3,5,4]]
            arr[:,[2,5]]*=-1
            self.groups[section][m].append(arr)
        ob.to_mesh_clear()
    def make(self,path):
        dg=bpy.context.evaluated_depsgraph_get()
        for ob in sorted(scene.objects,key=lambda o:o.name):
            if ob.type in ('MESH','CURVE'):self.collect(ob,dg)
        count=0
        for name,materials in self.groups.items():
            prim=[]
            for m,sets in materials.items():
                p=np.concatenate(sets,axis=0)
                # Quantize within a tenth of a millimetre, then index corners across the group.
                key=np.round(p*100000).astype(np.int32)
                _,select,inverse=np.unique(key,axis=0,return_inverse=True,return_index=True)
                v=p[select]
                idx=inverse.reshape(-1).astype(np.uint16 if len(v)<65535 else np.uint32)
                count+=len(idx)//3
                prim.append({'attributes':{'POSITION':self.accessor(v[:,:3]),'NORMAL':self.accessor(v[:,3:])},
                    'indices':self.accessor(idx,'SCALAR',34963),'material':m})
            i=len(self.data['meshes'])
            self.data['meshes'].append({'name':name,'primitives':prim})
            self.data['nodes'].append({'name':name,'mesh':i,'extras':{'section':name}})
            self.data['scenes'][0]['nodes'].append(i)
        self.data['buffers'].append({'byteLength':len(self.buffer)})
        manifest=json.dumps(self.data,separators=(',',':'),ensure_ascii=False).encode()
        manifest+=b' '*(-len(manifest)%4)
        with path.open('wb') as f:
            f.write(struct.pack('<4sIIII',b'glTF',2,28+len(manifest)+len(self.buffer),len(manifest),0x4e4f534a))
            f.write(manifest)
            f.write(struct.pack('<II',len(self.buffer),0x004e4942))
            f.write(self.buffer)
        print(path.name,'triangles',count,'bytes',path.stat().st_size)

def assemble(flight):
    sport.exterior(closed=flight,detail=.4 if flight else .45)
    if not flight:
        # The same curves supply the SVG section for the print edition and no-GPU mode.
        profile={k:[[round(float(r),4),round(float(h),4)] for r,h in points] for k,points in [('top',sport.TOP),('belly',sport.BELLY)]}
        (HOME/'src'/'profile.json').write_text(json.dumps(profile,indent=None)+'\n')
        (HOME/'src'/'walk'/'rim.json').write_text(json.dumps(sport.sightline(),separators=(',',':'))+'\n')
        sport.tunnel(cords=False)
        cabin.construct(lights=False,lod=0)
    Export().make(OUTPUT/('flight.glb' if flight else 'sport.glb'))

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--flight',action='store_true')
    assemble(parser.parse_args().flight)
