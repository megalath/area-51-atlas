/** Make a link preview from the project's own hangar render and wordmark. */
import {existsSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright'
import sharp from 'sharp'

const root=fileURLToPath(new URL('../',import.meta.url))
const executablePath=process.env.CHROMIUM||(existsSync(chromium.executablePath())?undefined:'/usr/bin/chromium')
const browser=await chromium.launch({executablePath,args:['--disable-dev-shm-usage','--disable-gpu']})
try{
  const page=await browser.newPage({viewport:{width:1200,height:630},deviceScaleFactor:2})
  const get=file=>readFileSync(root+file).toString('base64')
  const logo=readFileSync(root+'index.html','utf8').match(/<svg[\s\S]*?<\/svg>/)[0]
  await page.setContent(`<!doctype html><style>
    @font-face{font-family:Inter;src:url(data:font/woff2;base64,${get('node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2')});font-weight:100 900}
    @font-face{font-family:Mono;src:url(data:font/woff2;base64,${get('node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2')})}
    body{margin:0;background:#081117;overflow:hidden;color:white;--accent:#ff753a}
    img{position:absolute;top:-299px;left:-42px;width:1284px}
    section{position:absolute;inset:0;background:linear-gradient(#07111670,transparent 30%,transparent 56%,#060d13aa 78%,#050d11f5),radial-gradient(ellipse at 50% 44%,transparent 46%,#0a10154a)}
    header{display:flex;align-items:center;justify-content:center;font:800 54px/1 Inter;letter-spacing:-.05em;margin-top:464px}
    svg{width:101px;margin:0 22px 1px 0}
    span{font-weight:350;letter-spacing:.075em;font-size:50px;margin-left:15px}
    p{margin:15px 0;text-align:center;font:19px Mono;letter-spacing:.15em;color:#ecedef}
    b{color:#ff844b;margin:0 14px}
  </style><img src="data:image/webp;base64,${get('public/tour/hangar/f.webp')}" alt=""><section>
    <header>${logo}AREA 51<span>ATLAS</span></header>
    <p>INSIDE S-4<b>/</b>360° WALKTHROUGH</p>
  </section>`)
  await page.evaluate(async()=>{await document.fonts.ready;await document.querySelector('img').decode()})
  await sharp(await page.screenshot()).resize(1200,630).jpeg({quality:90,mozjpeg:true}).toFile(root+'public/share.jpg')
}finally{await browser.close()}
