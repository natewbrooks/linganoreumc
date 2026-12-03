const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
 try {
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 await page.route('**/*',async route=>{
  const url=new URL(route.request().url());if(url.port!=='5000') return route.continue();
  let data=[];
  if(url.pathname==='/admin/auth/login') data={user:{id:1,username:'admin',role:'admin'}};
  else if(url.pathname.includes('/settings/')) data={};
  else if(url.pathname==='/media/images/header/') data=Array.from({length:40},(_,i)=>({filePath:`http://localhost:5000/media/images/header/image-${i}.png`}));
  else if(url.pathname.endsWith('.png')) return route.fulfill({contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a7m8AAAAASUVORK5CYII=','base64')});
  await route.fulfill({json:data});
 });
 await page.goto('http://localhost:3001/settings/home');
 await page.getByRole('button',{name:'Add Header Images...',exact:true}).click();
 const modal=page.getByRole('dialog',{name:'Header Images'});await modal.waitFor();
 const box=await modal.boundingBox();assert.ok(box.width>=850,'Image picker is larger');
 const initial=await page.evaluate(()=>window.scrollY);
 await page.mouse.move(5,450);await page.mouse.wheel(0,600);await page.waitForTimeout(200);
 assert.equal(await page.evaluate(()=>window.scrollY),initial,'Backdrop cannot scroll the page');
 const grid=modal.locator('.overflow-y-auto');await grid.hover();await page.mouse.wheel(0,700);await page.waitForTimeout(200);
 assert.ok(await grid.evaluate(el=>el.scrollTop)>0,'Image grid scrolls');
 assert.equal(await page.evaluate(()=>window.scrollY),initial);
 await grid.evaluate(el=>{el.scrollTop=0});
 await modal.getByRole('button',{name:'Delete image-0.png',exact:true}).click();
 await page.getByRole('dialog',{name:'Please confirm'}).getByRole('button',{name:'Cancel',exact:true}).click();
 assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).overflow),'hidden','Nested dialog closing keeps parent scroll lock');
 await modal.getByRole('button',{name:'Close',exact:true}).click();
 assert.notEqual(await page.evaluate(()=>getComputedStyle(document.documentElement).overflow),'hidden');
 await page.mouse.move(700,600);await page.mouse.wheel(0,600);await page.waitForTimeout(200);
 assert.ok(await page.evaluate(()=>window.scrollY)>initial,'Page scrolling resumes');
 await page.setViewportSize({width:390,height:844});
 await page.getByRole('button',{name:'Add Header Images...',exact:true}).click();
 const mobileBox=await modal.boundingBox();assert.ok(mobileBox.width<=390 && mobileBox.height<=844);
 await page.keyboard.press('Escape');
 console.log('PASS: enlarged responsive image modal, foreground scrolling, background scroll lock, nested dialogs, and scroll restoration');
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
