"""Fetch the CC0 materials used by the offline set builder. No network at runtime."""
from pathlib import Path
import json, os, sys, hashlib, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urlparse

HOME = Path(__file__).resolve().parents[2]
CACHE = HOME / '.studio' / 'materials'
TEXTURES = {
    'hangar_concrete_floor': '4k', 'concrete_floor_worn_001': '4k',
    'scuffed_cement': '2k', 'garage_floor': '2k', 'concrete_wall_009': '2k',
    'painted_concrete_02': '2k', 'factory_wall': '2k',
    'dry_ground_rocks': '4k', 'aerial_ground_rock': '4k', 'quarry_wall_02': '2k',
    'sandy_gravel': '2k', 'rock_boulder_dry': '2k', 'asphalt_track': '2k',
    'concrete_slab_wall_02': '2k',
}
MODELS = """
portable_welding_cart metal_toolbox tool_cart old_military_crate power_box_01 utility_box_02
barrel_03 industrial_storage_cart wooden_military_crate security_camera_01
combination_wrench oil_tin propane_tank small_oil_can_01 cardboard_box_01 metal_trash_can
vintage_radio_transceiver industrial_microscope wall_clock vintage_video_camera
desk_lamp_arm_01 binder_notebook metal_office_desk office_notepads
namaqualand_boulder_02 namaqualand_boulder_04 namaqualand_boulder_06 namaqualand_rocks_01
shrub_01 wild_rooibos_bush shrub_04
""".split()
SKIES = ['qwantani_late_afternoon_puresky', 'qwantani_sunset_puresky', 'wasteland_clouds_puresky',
         'qwantani_dusk_2_puresky','qwantani_sunrise_puresky','sunflowers_puresky']

def download(path, item):
    url=item['url']
    if urlparse(url).hostname not in ('api.polyhaven.com','dl.polyhaven.org','dl.polyhaven.com') or CACHE.resolve() not in path.resolve().parents:
        raise ValueError(url)
    if path.exists() and path.stat().st_size == item.get('size',path.stat().st_size):
        return
    path.parent.mkdir(parents=True,exist_ok=True)
    for attempt in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'area-51-atlas/offline-studio'}),timeout=90) as r:
                b=r.read()
            if 'md5' in item and hashlib.md5(b).hexdigest()!=item['md5']:
                raise ValueError(f"Incomplete download {url}")
            path.write_bytes(b)
            return
        except Exception:
            if attempt==2: raise
            time.sleep(2**attempt)

def request(n):
    folder=CACHE/n
    download(folder/'files.json',{'url':f'https://api.polyhaven.com/files/{n}'})
    d=json.loads((folder/'files.json').read_text())
    if n in TEXTURES:
        for key in ['Diffuse','Rough','nor_gl','Displacement']:
            if key in d and 'jpg' in d[key][TEXTURES[n]]:
                download(folder/f'{key}.jpg',d[key][TEXTURES[n]]['jpg'])
    elif n in SKIES:
        download(folder/'sky.hdr',d['hdri']['4k']['hdr'])
    else:
        item=d['gltf']['1k']['gltf']
        download(folder/f'{n}.gltf',item)
        for f,j in item['include'].items(): download(folder/f,j)
    print('Ready',n,flush=True)

if __name__=='__main__':
    names=sys.argv[1:] or [*TEXTURES, *SKIES, *MODELS]
    with ThreadPoolExecutor(4) as pool:
        jobs={k:pool.submit(request,k) for k in names}
        failed=[]
        for n,j in jobs.items():
            if e:=j.exception():
                failed.append(n)
                print(n,e,flush=True)
        if failed: sys.exit('Unavailable: '+','.join(failed))
