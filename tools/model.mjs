import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { meshopt } from '@gltf-transform/functions'
import { MeshoptEncoder } from 'meshoptimizer'
import { mkdir,stat } from 'node:fs/promises'
await MeshoptEncoder.ready
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder})
await mkdir('public/model',{recursive:true})
for(const file of ['sport.glb','flight.glb']){
  const model=await io.read('.studio/export/'+file)
  await model.transform(meshopt({encoder:MeshoptEncoder,level:'high',quantizePosition:16,quantizeNormal:12}))
  const out='public/model/'+file
  await io.write(out,model)
  console.log(file,(await stat(out)).size,'bytes')
}
