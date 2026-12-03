const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
 try {
 const page=await browser.newPage({viewport:{width:430,height:900},isMobile:true,hasTouch:true});
 await page.route('http://localhost:5000/**',async r=>{
 const p=new URL(r.request().url()).pathname;
 let data=[];
 if(p==='/admin/auth/login')data={user:{id:1,username:'admin',role:'admin'}};
 else if(p==='/events/all')data=[{id:1,title:'Early Prayer',description:'Short morning prayer.'}];
 else if(p.startsWith('/settings/'))data={};
 await r.fulfill({json:data});
 });
 await page.goto('http://localhost:3001/events');
 const row=page.locator('.entry-list-row').first();await row.waitFor();
 const list=await page.locator('.entry-list').boundingBox();
 const content=await row.locator('.entry-content').boundingBox();
 assert(content.width>list.width-30,'Entry fills mobile list');
 const action=await row.locator('.entry-actions').boundingBox();
 assert(action.y>=content.y+content.height,'Actions sit below, not beside description');
 const heading=page.getByRole('heading',{name:'Admin Dashboard'});
 assert(await heading.isVisible());
 const toggle=page.locator('.cursor-pointer.h-\\[20px\\]');
 await toggle.click();assert.equal(await heading.isVisible(),false);
 await toggle.click();assert(await heading.isVisible());
 await toggle.click();
 await page.getByRole('button',{name:'General',exact:true}).click();
 await page.waitForURL('**/settings/general');assert(await heading.isVisible());
 console.log('PASS: full-width mobile entries, actions below, dashboard hidden during menu and restored on close/navigation');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
